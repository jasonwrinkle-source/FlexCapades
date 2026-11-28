"""Docs-skin computation helpers (split from build_docs_skin.py, 2026-11-28).

Exact mirrors of app-side logic in 03d0-outline-state.js (hot-list ladder
and BRR totals) used to precompute per-skin catalog statistics.
"""
import math


def _extract_hot_list_poles(val):
    if val is None:
        return None
    if isinstance(val, (int, float)) and not isinstance(val, bool) and math.isfinite(val):
        return {"_scalar": float(val)}
    if not isinstance(val, dict):
        return None
    if "advocacy" in val:
        adv = val["advocacy"]
        if isinstance(adv, (int, float)) and not isinstance(adv, bool) and math.isfinite(adv):
            return {"_scalar": float(adv)}
        if isinstance(adv, dict):
            poles = {
                k: float(v)
                for k, v in adv.items()
                if k not in ("intensity", "known", "mode")
                and isinstance(v, (int, float))
                and not isinstance(v, bool)
                and math.isfinite(v)
            }
            return poles if poles else None
        return None
    poles = {
        k: float(v)
        for k, v in val.items()
        if k not in ("intensity", "receptivity", "known", "mode")
        and isinstance(v, (int, float))
        and not isinstance(v, bool)
        and math.isfinite(v)
    }
    return poles if poles else None


def _layer_val(entry):
    d = str(entry.get("date") or "").strip()
    if d.lower() == "present":
        return float("inf")
    try:
        return float(d)
    except ValueError:
        return float("-inf")


def _compute_first_ladder(samples):
    """Exact Python mirror of sxGetHotListCache() in 03d0-outline-state.js.
    Returns (headline_archetype_count, first_ladder_count, first_ladder_est_mins)."""
    if not isinstance(samples, dict):
        return (0, 0, 0)
    by_topic = {}
    for _, s in samples.items():
        if not isinstance(s, dict) or s.get("local"):
            continue
        ratings = (s.get("payload") or {}).get("ratings")
        if not isinstance(ratings, dict):
            continue
        for tid, rv in ratings.items():
            poles = _extract_hot_list_poles(rv)
            if not poles:
                continue
            tm = by_topic.setdefault(tid, {})
            for pk, pv in poles.items():
                st = tm.get(pk)
                if st is None:
                    tm[pk] = [pv, pv, 1]
                else:
                    if pv < st[0]:
                        st[0] = pv
                    if pv > st[1]:
                        st[1] = pv
                    st[2] += 1

    fault_map = {}
    for tid, tm in by_topic.items():
        sm = 0.0
        cnt = 0
        mx = -1.0
        for st in tm.values():
            if st[2] >= 2:
                r = st[1] - st[0]
                sm += r
                cnt += 1
                if r > mx:
                    mx = r
        if cnt > 0:
            fault_map[tid] = (sm / cnt, mx, cnt)

    stack_groups = {}
    stack_order = []
    headline_keys = []
    for k, entry in samples.items():
        if not isinstance(entry, dict) or entry.get("local"):
            continue
        ratings = (entry.get("payload") or {}).get("ratings")
        if not isinstance(ratings, dict):
            continue
        sk = entry.get("stackKey") or entry.get("stack")
        if sk:
            if sk not in stack_groups:
                stack_groups[sk] = []
                stack_order.append(sk)
            stack_groups[sk].append(k)
        elif entry.get("kind") != "sample":
            headline_keys.append(k)
    for sk in stack_order:
        grp = stack_groups[sk]
        top_key = grp[0]
        for gk in grp[1:]:
            if _layer_val(samples[gk]) > _layer_val(samples[top_key]):
                top_key = gk
        headline_keys.append(top_key)

    n_arch = len(headline_keys)
    if n_arch < 2:
        return (n_arch, 0, 0)

    arch_ratings = [samples[k]["payload"]["ratings"] for k in headline_keys]
    cand_tids = sorted(fault_map.keys(), key=lambda tid: (-fault_map[tid][0], -fault_map[tid][1], tid))
    pairs = [(i, j) for i in range(n_arch) for j in range(i + 1, n_arch)]
    pair_count = len(pairs)

    active = []
    for tid in cand_tids:
        raws = []
        pk_set = set()
        rated_cnt = 0
        for a in range(n_arch):
            p = _extract_hot_list_poles(arch_ratings[a].get(tid))
            raws.append(p)
            if p:
                rated_cnt += 1
                pk_set.update(p.keys())
        if rated_cnt < 2 or not pk_set:
            continue
        pks = list(pk_set)
        klen = len(pks)
        row = []
        for ia, ib in pairs:
            va, vb = raws[ia], raws[ib]
            if not va or not vb:
                row.append(-1.0)
            else:
                row.append(sum(abs(va.get(pk, 0.0) - vb.get(pk, 0.0)) for pk in pks))
        is_multi = not (klen <= 1 or (klen == 2 and "give" in pk_set and "receive" in pk_set))
        active.append((tid, row, klen, is_multi))

    t_count = len(active)
    min_floor = min(t_count, 6)
    max_cap = min(t_count, 24)
    used = [False] * t_count
    cum_sum = [0.0] * pair_count
    cum_poles = [0] * pair_count
    ladder_count = 0
    est_sec = 0

    ladder_ids = []
    for _ in range(max_cap):
        best_t = -1
        best_obj = -1e18
        for t in range(t_count):
            if used[t]:
                continue
            _, row, kl, _ = active[t]
            mn = 1e9
            soft = 0.0
            for p in range(pair_count):
                d = row[p]
                s = cum_sum[p]
                c = cum_poles[p]
                if d >= 0:
                    s += d
                    c += kl
                snr = (s / math.sqrt(c)) if c > 0 else 0.0
                if snr < mn:
                    mn = snr
                soft -= math.exp(-snr / 25.0)
            obj = mn * 100.0 + soft
            if obj > best_obj:
                best_obj = obj
                best_t = t
        if best_t < 0:
            break
        used[best_t] = True
        ladder_count += 1
        tid, row, kl, is_multi = active[best_t]
        ladder_ids.append(tid)
        est_sec += 25 if is_multi else 15
        min_snr = 1e9
        for p in range(pair_count):
            if row[p] >= 0:
                cum_sum[p] += row[p]
                cum_poles[p] += kl
            snr = (cum_sum[p] / math.sqrt(cum_poles[p])) if cum_poles[p] > 0 else 0.0
            if snr < min_snr:
                min_snr = snr
        if ladder_count >= min_floor and min_snr >= 75.0:
            break

    est_min = max(1, round(est_sec / 60.0)) if ladder_count else 0
    return (n_arch, ladder_count, est_min, ladder_ids)


def _compute_brr_totals(cats, ladder_ids, total_topics):
    """Exact mirror of Phase 2 (BRR to 3/cat) and Phase 3 (BRR to 6/cat) cumulative totals."""
    used = set()
    topic_branch = {}
    branch_counts = {}
    branch_totals = {}
    for c in cats:
        bname = c.get("name") or ""
        branch_counts[bname] = 0
        tids = []
        for t in (c.get("topics") or []) + (c.get("parentTopics") or []):
            tid = t.get("id") if isinstance(t, dict) else None
            if tid and tid not in topic_branch:
                topic_branch[tid] = bname
                tids.append(tid)
        for s in (c.get("subcategories") or []):
            for t in (s.get("topics") or []) + (s.get("parentTopics") or []):
                tid = t.get("id") if isinstance(t, dict) else None
                if tid and tid not in topic_branch:
                    topic_branch[tid] = bname
                    tids.append(tid)
        branch_totals[bname] = len(tids)

    p1 = 0
    for tid in ladder_ids:
        if tid in topic_branch and tid not in used:
            used.add(tid)
            branch_counts[topic_branch[tid]] += 1
            p1 += 1

    # Phase 2: BRR to 3 per category
    p2_added = 0
    for bname, tot in branch_totals.items():
        need = max(0, min(3, tot) - branch_counts[bname])
        branch_counts[bname] += need
        p2_added += need
    core_cum = p1 + p2_added

    # Phase 3: BRR to 6 per category on non-compact maps
    n_cats = len(cats)
    allow_p3 = n_cats > 0 and (6 * n_cats <= int(total_topics * 0.8)) and (core_cum < int(total_topics * 0.8))
    deeper_cum = 0
    if allow_p3:
        p3_added = 0
        for bname, tot in branch_totals.items():
            need = max(0, min(6, tot) - branch_counts[bname])
            branch_counts[bname] += need
            p3_added += need
        if p3_added > 0:
            deeper_cum = core_cum + p3_added

    return (core_cum, deeper_cum)

