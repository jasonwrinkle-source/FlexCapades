#!/usr/bin/env python3
"""Corrected Rev 4.2 archetype-projection reference (research only).

Implements signed dispersion-weighted Ks_net+ with the corrections required by
Chatterine's 2026-12-06 independent review.  This is a component-level
reference: callers supply normalized signed components (the seven settled
pair-engine readings X1-X7 are applied during normalization, upstream of this
kernel; see the companion correction note).  No production code, no build.

Semantics that differ from / qualify the 2026-12-03 model report:
  * Zero energy (empty overlap, all-zero, one-sided zero, or zero-dispersion
    fallback still zero) returns status="unavailable" with score=None.
    It never fabricates 100 or 0.  An explicit 0 component is known data:
    it counts as shared, with zero energy.
  * The signed evidence ramp is retained exactly as ruled.  Every result
    discloses shared count, ramp, and evidence status, so a sparse
    opposition attenuated toward zero (e.g. -12.5 on 1 of 8 topics) is
    labelled insufficient-evidence, not greater affinity.
  * Ties are reported as tie groups; an exact subset can tie full self.
    No unique-identity claim is made.  The self guarantee is qualified:
    exact self scores 100 only with positive weighted energy and full ramp.
  * Dispersion weights are catalog-revision pinned (revision is required
    and echoed); zero-dispersion fallback to share weights is disclosed.
  * Missing components are missing, never zero.  Only authorized-scope,
    non-limit topics are read, counted, named, or used as drivers.
  * Distinctive drivers are pool-relative excess over the pool mean s_dot,
    labelled as such; eligibility requires s_dot >= tau AND excess > 0.
    No eligible drivers returns an empty list, never a raw-similarity
    fallback.  Divergence receipts report the per-topic maximum opposition
    separately from the mean opposition used in the kernel.
  * Calibration printout corrected: rho_T3 = 0.25 (ruled, superseding
    0.50), Tier 1 transition Option B (gradual blend), H1 gains .55/.70
    provisional and configurable, OI-1..10 closed.
"""
import json
import math
import os
import sys

TAU = 0.10
N_MIN_UNC = 8
RHO_T2 = 0.75
RHO_T3 = 0.25            # ruled 2026-12-02; supersedes provisional 0.50
TRANSITION = "Option B"  # gradual blend, ruled; Option A not adopted
H1_GAINS = (0.55, 0.70)  # provisional, skin-configurable (OI-4)


def transition_lambda(n_t):
    """Option B gradual Tier 1 blend weight, n_t in [30, 200]."""
    return min(1.0, max(0.0, (n_t - 30) / 170.0))


def calibration_printout():
    return {
        "rho_T2": RHO_T2,
        "rho_T3": RHO_T3,
        "tier1_transition": TRANSITION,
        "transition_lambda": {str(n): transition_lambda(n) for n in (30, 115, 200)},
        "h1_gains_provisional": list(H1_GAINS),
        "n_min_unc": N_MIN_UNC,
        "tau": TAU,
        "open_items": "OI-1..10 closed (Rev 4.2); calibration residue only",
    }


def _topic_terms(u_comp, a_comp):
    """Per-topic s_dot, mean opposition, max opposition, energies.

    Only components present on both sides participate; a missing component
    is unknown, not zero.  Returns None when there is no common component.
    """
    common = [k for k in u_comp if k in a_comp]
    if not common:
        return None
    s_dot = s_min_mean = 0.0
    s_min_max = 0.0
    e_u = e_a = 0.0
    for k in common:
        x, y = u_comp[k], a_comp[k]
        if x * y >= 0:
            s_dot += (1.0 - abs(x - y) / 200.0) * math.sqrt(abs(x) * abs(y)) / 100.0
            opp = 0.0
        else:
            opp = min(abs(x), abs(y)) / 100.0
        s_min_mean += opp
        s_min_max = max(s_min_max, opp)
        e_u += abs(x) / 100.0
        e_a += abs(y) / 100.0
    n = len(common)
    return {
        "s_dot": s_dot / n,
        "s_minus_mean": s_min_mean / n,
        "s_minus_max": s_min_max,
        "e_u": e_u / n,
        "e_a": e_a / n,
        "common_components": sorted(common),
    }


def project(user, candidate, *, authorized_scope, catalog_revision,
            share=None, dispersion=None, favorites=None, limits=None,
            tau_n=N_MIN_UNC):
    """Signed Ks_net+ projection of user onto candidate.

    user/candidate: {topic_id: {component: signed value in [-100, 100]}}.
    authorized_scope: iterable of topic ids the caller may read; topics
    outside it are never read, counted, or named.  limits: topic ids
    excluded by either side.  share/dispersion: per-topic weights;
    dispersion is sigma_t for the pinned catalog_revision (required).
    """
    if not catalog_revision:
        raise ValueError("catalog_revision is required: dispersion weights "
                         "are revision-pinned and must be disclosed")
    scope = set(authorized_scope)
    limits = set(limits or ())
    share = share or {}
    dispersion = dispersion or {}
    favorites = set(favorites or ())

    rows = []
    user_pair_rated = 0
    for tid in sorted(scope):
        if tid in limits or tid not in user:
            continue
        user_pair_rated += 1
        if tid not in candidate:
            continue
        terms = _topic_terms(user[tid], candidate[tid])
        if terms is None:
            continue
        base = share.get(tid, 1.0) * (1.25 if tid in favorites else 1.0)
        rows.append({"topic": tid, "base_weight": base,
                     "sigma": dispersion.get(tid, 0.0), **terms})

    shared = len(rows)
    eff_tau = min(tau_n, max(1, user_pair_rated)) if tau_n > 0 else 1
    ramp = min(1.0, shared / eff_tau) if tau_n > 0 else 1.0
    base_result = {
        "shared": shared,
        "user_pair_rated": user_pair_rated,
        "ramp": ramp,
        "evidence_status": ("insufficient-evidence" if ramp < 1.0
                            else "sufficient-by-ramp"),
        "sparse": shared < N_MIN_UNC,
        "catalog_revision": catalog_revision,
        "rows": rows,
    }
    if shared == 0:
        return {**base_result, "status": "unavailable", "score": None,
                "k_net": None, "reason": "empty-overlap",
                "weight_mode_effective": None}

    def aggregate(mode):
        num = w_eu = w_ea = 0.0
        for r in rows:
            w = r["base_weight"] * (r["sigma"] if mode == "dispersion" else 1.0)
            num += w * (r["s_dot"] - r["s_minus_mean"])
            w_eu += w * r["e_u"]
            w_ea += w * r["e_a"]
        return num, w_eu, w_ea

    mode = "dispersion"
    num, w_eu, w_ea = aggregate(mode)
    if w_eu <= 0.0 or w_ea <= 0.0:
        # Zero-dispersion fallback to share weights, disclosed.  If the
        # fallback is still zero-energy, the result is unavailable below.
        mode = "share-fallback-zero-dispersion"
        num, w_eu, w_ea = aggregate("share")
    if w_eu <= 0.0 or w_ea <= 0.0:
        reason = ("zero-energy-both" if w_eu <= 0.0 and w_ea <= 0.0
                  else "zero-energy-one-sided")
        return {**base_result, "status": "unavailable", "score": None,
                "k_net": None, "reason": reason,
                "weight_mode_effective": mode}

    k_net = num / math.sqrt(w_eu * w_ea)
    assert -1.0 - 1e-12 <= k_net <= 1.0 + 1e-12, k_net
    return {**base_result, "status": "available",
            "score": 100.0 * k_net * ramp, "k_net": k_net,
            "reason": None, "weight_mode_effective": mode}


def rank(user, pool, **kwargs):
    """Rank pool {name: candidate}.  Unavailable results are never ranked
    as 0; exact-score ties form tie groups (no unique-identity claim)."""
    results = {name: project(user, cand, **kwargs)
               for name, cand in pool.items()}
    available = sorted(
        ((n, r) for n, r in results.items() if r["status"] == "available"),
        key=lambda kv: (-kv[1]["score"], kv[0]))
    tie_groups = []
    for name, r in available:
        if tie_groups and abs(tie_groups[-1][0][1]["score"] - r["score"]) <= 1e-12:
            tie_groups[-1].append((name, r))
        else:
            tie_groups.append([(name, r)])
    return {
        "ranked": [{"name": n, "score": r["score"], "shared": r["shared"],
                    "ramp": r["ramp"], "evidence_status": r["evidence_status"]}
                   for n, r in available],
        "tie_groups": [[n for n, _ in g] for g in tie_groups if len(g) > 1],
        "unavailable": [{"name": n, "reason": r["reason"],
                         "shared": r["shared"]}
                        for n, r in sorted(results.items())
                        if r["status"] == "unavailable"],
        "results": results,
    }


def receipts(user, pool, name, *, tau=TAU, **kwargs):
    """Pool-relative distinctive drivers + divergence receipts for one
    candidate.  Drivers are excess over the pool mean s_dot per topic --
    not absolute closeness -- and are labelled accordingly."""
    results = {n: project(user, c, **kwargs) for n, c in pool.items()}
    dot_by_topic = {}
    for r in results.values():
        for row in r["rows"]:
            dot_by_topic.setdefault(row["topic"], []).append(row["s_dot"])
    pool_mean = {t: sum(v) / len(v) for t, v in dot_by_topic.items()}

    target = results[name]
    drivers, divergences = [], []
    for row in target["rows"]:
        excess = row["s_dot"] - pool_mean[row["topic"]]
        if row["s_dot"] >= tau and excess > 0.0:
            drivers.append({
                "topic": row["topic"], "s_dot": row["s_dot"],
                "pool_mean_s_dot": pool_mean[row["topic"]],
                "excess": excess,
                "rank_key": excess * math.sqrt(row.get("sigma", 0.0) ** 2 + 1e-6),
            })
        if row["s_minus_max"] >= tau:
            divergences.append({
                "topic": row["topic"],
                "s_minus_max": row["s_minus_max"],
                "s_minus_mean": row["s_minus_mean"],
            })
    drivers.sort(key=lambda d: (-d["rank_key"], d["topic"]))
    divergences.sort(key=lambda d: (-d["s_minus_max"], d["topic"]))
    return {
        "driver_label": "pool-relative distinctive drivers "
                        "(excess over pool mean; not absolute closeness)",
        "driver_threshold": {"s_dot_min": tau, "excess_must_be_positive": True},
        "distinctive_drivers": drivers[:3],
        "divergence_label": "top opposition by per-topic maximum "
                            "(mean opposition is the kernel term, reported separately)",
        "divergences": divergences[:2],
    }


# ---------------------------------------------------------------- fixtures
def _topics(n, value, prefix="t"):
    return {f"{prefix}{i}": {"c": value} for i in range(n)}


def build_fixtures():
    rev = "fixture-catalog-rev-1"
    sigma8 = {f"t{i}": 0.5 for i in range(8)}
    fx = {}

    # Zero-energy family: unavailable, never 100 or 0.
    fx["empty_overlap"] = project(_topics(8, 100), _topics(8, 100, "x"),
                                  authorized_scope=[f"t{i}" for i in range(8)],
                                  catalog_revision=rev, dispersion=sigma8)
    fx["all_zero"] = project(_topics(8, 0), _topics(8, 0),
                             authorized_scope=list(sigma8),
                             catalog_revision=rev, dispersion=sigma8)
    fx["one_sided_zero"] = project(_topics(8, 100), _topics(8, 0),
                                   authorized_scope=list(sigma8),
                                   catalog_revision=rev, dispersion=sigma8)
    fx["zero_dispersion_fallback_still_zero"] = project(
        _topics(8, 0), _topics(8, 50), authorized_scope=list(sigma8),
        catalog_revision=rev, dispersion={t: 0.0 for t in sigma8})
    # Zero dispersion with positive energy: disclosed share fallback.
    fx["zero_dispersion_fallback"] = project(
        _topics(8, 100), _topics(8, 100), authorized_scope=list(sigma8),
        catalog_revision=rev, dispersion={t: 0.0 for t in sigma8})
    # Explicit zero is known: counts as shared beside positive topics.
    u = _topics(8, 100); u["t0"] = {"c": 0}
    fx["explicit_zero_known"] = project(u, _topics(8, 100),
                                        authorized_scope=list(sigma8),
                                        catalog_revision=rev, dispersion=sigma8)

    # Signed sparse ordering: retained score, disclosed insufficiency.
    user8 = _topics(8, 100)
    pool = {"sparse-opposition": {"t0": {"c": -100}},
            "full-opposition": _topics(8, -100),
            "exact-self": _topics(8, 100),
            "exact-subset-8-of-16": _topics(8, 100)}
    user16 = {**_topics(16, 100)}
    fx["sparse_opposition"] = project(user8, pool["sparse-opposition"],
                                      authorized_scope=list(sigma8),
                                      catalog_revision=rev, dispersion=sigma8)
    fx["full_opposition"] = project(user8, pool["full-opposition"],
                                    authorized_scope=list(sigma8),
                                    catalog_revision=rev, dispersion=sigma8)
    ranked = rank(user8, {k: pool[k] for k in
                          ("sparse-opposition", "full-opposition")},
                  authorized_scope=list(sigma8), catalog_revision=rev,
                  dispersion=sigma8)
    fx["sparse_ordering"] = {k: ranked[k] for k in ("ranked", "tie_groups",
                                                     "unavailable")}

    # Tie: eight-topic exact subset ties full self at 100.
    sigma16 = {f"t{i}": 0.5 for i in range(16)}
    tied = rank(user16, {"full-self": _topics(16, 100),
                         "exact-subset": _topics(8, 100)},
                authorized_scope=list(sigma16), catalog_revision=rev,
                dispersion=sigma16)
    fx["subset_tie"] = {k: tied[k] for k in ("ranked", "tie_groups",
                                              "unavailable")}

    # Missing component is not zero; scope excludes private topics entirely.
    fx["missing_component"] = project(
        {"t0": {"a": 100, "b": 100}}, {"t0": {"a": 100}},
        authorized_scope=["t0"], catalog_revision=rev,
        dispersion={"t0": 0.5})
    fx["scope_exclusion"] = project(
        {"t0": {"c": 100}, "private": {"c": -100}},
        {"t0": {"c": 100}, "private": {"c": 100}},
        authorized_scope=["t0"], catalog_revision=rev,
        dispersion={"t0": 0.5, "private": 0.5})

    # Drivers: negative excess / no eligible drivers; divergence max vs mean.
    dpool = {"target": {"t0": {"c": 50}, "t1": {"c": 100}},
             "peer": {"t0": {"c": 100}, "t1": {"c": 100}}}
    fx["drivers_negative_excess"] = receipts(
        {"t0": {"c": 100}, "t1": {"c": 100}}, dpool, "target",
        authorized_scope=["t0", "t1"], catalog_revision=rev,
        dispersion={"t0": 0.5, "t1": 0.5})
    fx["divergence_max_vs_mean"] = receipts(
        {"t0": {"a": 100, "b": 100}},
        {"target": {"t0": {"a": -100, "b": 100}}}, "target",
        authorized_scope=["t0"], catalog_revision=rev,
        dispersion={"t0": 0.5})

    fx["calibration"] = calibration_printout()

    # Strip row detail for a stable, reviewable fixture file.
    def clean(o):
        if isinstance(o, dict):
            return {k: clean(v) for k, v in o.items() if k != "rows"}
        if isinstance(o, list):
            return [clean(v) for v in o]
        if isinstance(o, float):
            return round(o, 12)
        return o
    return clean(fx)


def check_fixtures(fx):
    assert fx["empty_overlap"]["status"] == "unavailable"
    assert fx["empty_overlap"]["score"] is None
    for key in ("all_zero", "one_sided_zero",
                "zero_dispersion_fallback_still_zero"):
        assert fx[key]["status"] == "unavailable" and fx[key]["score"] is None, key
    assert fx["zero_dispersion_fallback"]["weight_mode_effective"] == \
        "share-fallback-zero-dispersion"
    assert fx["zero_dispersion_fallback"]["score"] == 100.0
    assert fx["explicit_zero_known"]["shared"] == 8
    assert fx["sparse_opposition"]["score"] == -12.5
    assert fx["sparse_opposition"]["evidence_status"] == "insufficient-evidence"
    assert fx["sparse_opposition"]["shared"] == 1
    assert fx["sparse_opposition"]["ramp"] == 0.125
    assert fx["full_opposition"]["score"] == -100.0
    assert [r["name"] for r in fx["sparse_ordering"]["ranked"]] == \
        ["sparse-opposition", "full-opposition"]
    assert fx["subset_tie"]["tie_groups"] == [["exact-subset", "full-self"]]
    assert all(r["score"] == 100.0 for r in fx["subset_tie"]["ranked"])
    assert fx["missing_component"]["score"] == 100.0
    assert fx["scope_exclusion"]["shared"] == 1
    assert fx["scope_exclusion"]["score"] == 100.0
    # t0 excess is negative for target; t1 excess is 0 -> no eligible drivers.
    assert fx["drivers_negative_excess"]["distinctive_drivers"] == []
    div = fx["divergence_max_vs_mean"]["divergences"]
    assert div and div[0]["s_minus_max"] == 1.0 and div[0]["s_minus_mean"] == 0.5
    cal = fx["calibration"]
    assert cal["rho_T3"] == 0.25 and cal["tier1_transition"] == "Option B"
    assert cal["transition_lambda"] == {"30": 0.0, "115": 0.5, "200": 1.0}


def main(argv):
    fx = build_fixtures()
    check_fixtures(fx)
    here = os.path.dirname(os.path.abspath(__file__))
    fixture_path = os.path.join(
        here, "2026-12-06-clawdia-projection-corrected-fixtures.json")
    if "--write-fixtures" in argv:
        with open(fixture_path, "w", encoding="utf-8") as fh:
            json.dump(fx, fh, indent=2, sort_keys=True)
            fh.write("\n")
        print(f"wrote {fixture_path}")
    elif os.path.exists(fixture_path):
        with open(fixture_path, encoding="utf-8") as fh:
            assert json.load(fh) == fx, "fixtures drifted; regenerate"
        print("fixtures match")
    print(json.dumps(calibration_printout(), indent=2, sort_keys=True))
    print("ALL CORRECTED-REFERENCE CHECKS PASSED")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
