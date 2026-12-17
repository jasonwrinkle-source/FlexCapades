#!/usr/bin/env python3
"""
Deterministic, idempotent application script for the Owner-Approved & Plan-Gate-Cleared
Forescapades (48 items) + Questcapades (6 items) Geometry Integration Pass.

Reads baseline files from `git show HEAD:...` so repeated runs are 100% deterministic.

Author: Gemineigh (Gemini)
Date: 2026-12-17
"""

import copy
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path("/home/jason/FlexCapades")
OUT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(OUT_DIR))

import fq_geometry_data as D  # noqa: E402

QUEST_PATH = ROOT / "app/data/skins/questcapades.json"
FORES_PATH = ROOT / "app/data/skins/forescapades.json"
SNAP23_PATH = ROOT / "docs/collaboration/RESEARCH/2026-12-06-clawdia-reasonlist23-freeze-snapshot.json"
REC23_PATH = ROOT / "docs/collaboration/RESEARCH/2026-12-06-clawdia-reasonlist23-reconciliation-record.json"


def git_show_json(rel_path: str):
    out = subprocess.check_output(["git", "show", f"HEAD:{rel_path}"], cwd=ROOT)
    return json.loads(out.decode("utf-8"))


def iter_topic_lists(skin_data):
    for cat in skin_data.get("categories", []):
        if isinstance(cat.get("topics"), list):
            yield cat["topics"]
        if isinstance(cat.get("parentTopics"), list):
            yield cat["parentTopics"]
        for sub in cat.get("subcategories", []):
            if isinstance(sub.get("topics"), list):
                yield sub["topics"]
            if isinstance(sub.get("parentTopics"), list):
                yield sub["parentTopics"]


def build_topic_map(skin_data):
    out = {}
    for tlist in iter_topic_lists(skin_data):
        for t in tlist:
            out[t["id"]] = t
    return out


def make_reason(rid: str, text: str) -> dict:
    return {"id": rid, "text": text, "source": "research", "weighable": True}


def tile_reasons(reason_list: list) -> str:
    return "; ".join(r["text"] for r in reason_list)


def sha256_str(s: str) -> str:
    return hashlib.sha256(s.encode("utf-8")).hexdigest()


def md5_file(p: Path) -> str:
    return hashlib.md5(p.read_bytes()).hexdigest()


def count_skin_stats(skin_data):
    tmap = build_topic_map(skin_data)
    poles = 0
    reasons = 0
    for t in tmap.values():
        for pk, rv in (t.get("research") or {}).items():
            if isinstance(rv, dict) and isinstance(rv.get("reasons"), str):
                poles += 1
                reasons += len(rv.get("reasonList") or [])
    return len(tmap), poles, reasons


def apply_quest(quest: dict):
    tmap = build_topic_map(quest)

    # 1. Batch A (4 topics, ZERO rating moves, research untouched)
    for tid, spec in D.QUEST_BATCH_A.items():
        t = tmap[tid]
        if "name" in spec:
            t["name"] = spec["name"]
        if "question" in spec:
            t["question"] = spec["question"]
        if "hovertip_issue" in spec:
            if not isinstance(t.get("hovertip"), dict):
                t["hovertip"] = {}
            t["hovertip"]["issue"] = spec["hovertip_issue"]

    # 2. Batch B: xqu0068 (single -> give_receive)
    t68 = tmap["xqu0068"]
    s68 = D.QUEST_XQU0068_GIVE_RECEIVE
    t68["type"] = s68["type"]
    t68["give_label"] = s68["give_label"]
    t68["receive_label"] = s68["receive_label"]
    t68["question"] = s68["question"]
    t68.pop("widget", None)
    t68.pop("archetype", None)
    t68.pop("poles", None)
    new_res68 = {}
    for pk in ("give", "receive"):
        ps = s68["research"][pk]
        rl = [make_reason(f"R:xqu0068:{pk}#{i}", txt) for i, txt in enumerate(ps["reasons"], 1)]
        new_res68[pk] = {
            "reasons": tile_reasons(rl),
            "statistic": ps["statistic"],
            "move": ps["move"],
            "reasonList": rl,
        }
    t68["research"] = new_res68

    # 3. Batch B: xqu0073 (re-pole on GM prep volume)
    t73 = tmap["xqu0073"]
    s73 = D.QUEST_XQU0073_REPOLE
    t73["widget"] = s73["widget"]
    t73["archetype"] = s73["archetype"]
    t73["question"] = s73["question"]
    t73["hovertip"] = copy.deepcopy(s73["hovertip"])
    t73["poles"] = copy.deepcopy(s73["poles"])
    new_res73 = {}
    for p in s73["poles"]:
        pk = p["key"]
        ps = s73["research"][pk]
        rl = [make_reason(f"R:xqu0073:{pk}#{i}", txt) for i, txt in enumerate(ps["reasons"], 1)]
        new_res73[pk] = {
            "reasons": tile_reasons(rl),
            "statistic": ps["statistic"],
            "move": ps["move"],
            "reasonList": rl,
        }
    t73["research"] = new_res73

    # 4. Migrate Quest samples (archive ONLY xqu0068 and xqu0073)
    sample_removed = {}
    archived_set = set(D.QUEST_ARCHIVED_IDS)
    for sk, sv in quest["samples"].items():
        ratings = sv["payload"]["ratings"]
        removed = [tid for tid in D.QUEST_ARCHIVED_IDS if tid in ratings]
        for tid in removed:
            del ratings[tid]
        sv["count"] = len(ratings)
        if removed:
            sample_removed[sk] = removed

    return sample_removed


def apply_fores(fores: dict):
    # Keep deep copy of baseline topic map for clean inheritance
    base_map = copy.deepcopy(build_topic_map(fores))
    tmap = build_topic_map(fores)

    # Archive xfo0005 verbatim before removal
    archived_xfo0005 = copy.deepcopy(base_map["xfo0005"])

    # --- Stage A: 5 Leaked Reviewer Notes Cleaned + 12 Batch A (+ xfo0001) ---
    leaked_touched_poles = set()
    for (tid, pk, rid), clean_text in D.FORES_LEAKED_NOTE_FIXES.items():
        pole_res = tmap[tid]["research"][pk]
        found = False
        for r in pole_res["reasonList"]:
            if r["id"] == rid:
                r["text"] = clean_text
                found = True
                break
        assert found, f"Missing leaked reason {rid} on {tid}|{pk}"
        leaked_touched_poles.add((tid, pk))
    for tid, pk in leaked_touched_poles:
        pole_res = tmap[tid]["research"][pk]
        pole_res["reasons"] = tile_reasons(pole_res["reasonList"])

    for tid, spec in D.FORES_BATCH_A.items():
        t = tmap[tid]
        if "name" in spec:
            t["name"] = spec["name"]
        if "question" in spec:
            t["question"] = spec["question"]
            if isinstance(t.get("hovertip"), dict):
                t["hovertip"]["issue"] = spec["question"]
        if "pole_labels" in spec:
            for p in t["poles"]:
                if p["key"] in spec["pole_labels"]:
                    p["label"] = spec["pole_labels"][p["key"]]
        if "hovertip_pole_labels" in spec:
            for idx, lbl in spec["hovertip_pole_labels"].items():
                t["hovertip"]["poles"][idx]["label"] = lbl
        if "hovertip_poles_override" in spec:
            for idx, obj in spec["hovertip_poles_override"].items():
                t["hovertip"]["poles"][idx] = copy.deepcopy(obj)

    # --- Stage B2: 6 Additive triangle -> diamond (existing 3 poles untouched!) ---
    for tid, spec in D.FORES_ADDITIVE_DIAMONDS.items():
        t = tmap[tid]
        assert t["widget"] == "triangle" and len(t["poles"]) == 3, f"{tid} expected 3-pole triangle"
        t["widget"] = "diamond"
        t["archetype"] = "simplex"
        if "question" in spec:
            t["question"] = spec["question"]
            t["hovertip"]["issue"] = spec["question"]
        np = spec["new_pole"]
        t["poles"].append({"key": np["key"], "label": np["label"]})
        t["hovertip"]["poles"].append({"label": np["label"], "text": np["hovertip_text"]})
        rl = [make_reason(f"R:{tid}:{np['key']}#{i}", txt) for i, txt in enumerate(np["reasons"], 1)]
        t["research"][np["key"]] = {
            "reasons": tile_reasons(rl),
            "statistic": np["statistic"],
            "move": np["move"],
            "reasonList": rl,
        }

    # --- Stage C1 (part 1): Merge appends onto unchanged-shape survivors ---
    for (tid, pk), extra_texts in D.FORES_MERGE_APPENDS.items():
        pole_res = tmap[tid]["research"][pk]
        rl = pole_res["reasonList"]
        # Ensure canonical-before-#LT ordering
        assert all("#LT" not in r["id"] for r in rl), f"Unexpected #LT on {tid}|{pk}"
        max_n = max(int(r["id"].split("#")[1]) for r in rl)
        for offset, txt in enumerate(extra_texts, 1):
            rl.append(make_reason(f"R:{tid}:{pk}#{max_n + offset}", txt))
        pole_res["reasons"] = tile_reasons(rl)

    # Helper to materialize a pole's research dict cleanly
    def build_pole_research(tid: str, pspec: dict):
        pk = pspec["key"]
        if "inherit_from" in pspec:
            src_tid, src_pk = pspec["inherit_from"]
            src_res = copy.deepcopy(base_map[src_tid]["research"][src_pk])
            extras = pspec.get("append_reasons") or []
            if src_tid == tid and src_pk == pk and not extras and "override_stat" not in pspec and "override_move" not in pspec:
                # 100% verbatim carry (preserves existing reason IDs & reasons string!)
                return src_res
            if src_tid == tid and src_pk == pk:
                # Same topic & key with appended reasons: keep existing IDs, append sequential #N
                rl = src_res["reasonList"]
                assert all("#LT" not in r["id"] for r in rl), f"Unexpected #LT on {tid}|{pk}"
                max_n = max(int(r["id"].split("#")[1]) for r in rl)
                for offset, txt in enumerate(extras, 1):
                    rl.append(make_reason(f"R:{tid}:{pk}#{max_n + offset}", txt))
            else:
                # Re-keyed or moved from another topic: mint clean canonical R:tid:pk#1..N
                texts = [r["text"] for r in src_res["reasonList"]] + list(extras)
                rl = [make_reason(f"R:{tid}:{pk}#{i}", txt) for i, txt in enumerate(texts, 1)]
            return {
                "reasons": tile_reasons(rl),
                "statistic": pspec.get("override_stat", src_res["statistic"]),
                "move": pspec.get("override_move", src_res["move"]),
                "reasonList": rl,
            }
        else:
            rl = [make_reason(f"R:{tid}:{pk}#{i}", txt) for i, txt in enumerate(pspec["reasons"], 1)]
            return {
                "reasons": tile_reasons(rl),
                "statistic": pspec["statistic"],
                "move": pspec["move"],
                "reasonList": rl,
            }

    # --- Stages B1, B3, B4, C1 (xfo0024), C2 (split parents): Rebuild topics ---
    for tid, spec in D.FORES_REBUILDS.items():
        t = tmap[tid]
        if "name" in spec:
            t["name"] = spec["name"]
        t["widget"] = spec["widget"]
        t["archetype"] = spec["archetype"]
        t["question"] = spec["question"]
        t["poles"] = [{"key": p["key"], "label": p["label"]} for p in spec["poles"]]
        t["hovertip"] = {
            "issue": spec["question"],
            "poles": [{"label": p["label"], "text": p["hovertip_text"]} for p in spec["poles"]],
        }
        new_res = {}
        for p in spec["poles"]:
            new_res[p["key"]] = build_pole_research(tid, p)
        t["research"] = new_res

    # --- Stage C2: Insert 3 new split topics (xfo0120, xfo0121, xfo0122) ---
    for sspec in D.FORES_NEW_SPLITS:
        after_id = sspec["after_id"]
        nt = copy.deepcopy(sspec["topic"])
        tid = nt["id"]
        assert tid not in tmap, f"Collision on new split ID {tid}"
        nt["poles"] = [{"key": p["key"], "label": p["label"]} for p in sspec["poles"]]
        nt["hovertip"] = {
            "issue": nt["question"],
            "poles": [{"label": p["label"], "text": p["hovertip_text"]} for p in sspec["poles"]],
        }
        nt["research"] = {p["key"]: build_pole_research(tid, p) for p in sspec["poles"]}

        inserted = False
        for tlist in iter_topic_lists(fores):
            for idx, item in enumerate(tlist):
                if item["id"] == after_id:
                    tlist.insert(idx + 1, nt)
                    inserted = True
                    break
            if inserted:
                break
        assert inserted, f"Could not find insertion anchor {after_id} for {tid}"

    # --- Stage C1: Remove 7 retired topics ---
    retired_set = set(D.FORES_RETIRED_IDS)
    removed_ids = []
    for tlist in iter_topic_lists(fores):
        kept = []
        for item in tlist:
            if item["id"] in retired_set:
                removed_ids.append(item["id"])
            else:
                kept.append(item)
        tlist[:] = kept
    assert sorted(removed_ids) == sorted(D.FORES_RETIRED_IDS), f"Retired mismatch: {removed_ids}"

    # --- Migrate Fores samples (archive ONLY the 30 archived IDs) ---
    sample_removed = {}
    for sk, sv in fores["samples"].items():
        ratings = sv["payload"]["ratings"]
        removed = [tid for tid in D.FORES_ARCHIVED_IDS if tid in ratings]
        for tid in removed:
            del ratings[tid]
        sv["count"] = len(ratings)
        if removed:
            sample_removed[sk] = removed

    return archived_xfo0005, sample_removed


def self_audit(quest: dict, fores: dict):
    errors = []

    # Check Quest + Fores invariants
    for skin_name, data, expected_topics in [
        ("questcapades", quest, 82),
        ("forescapades", fores, 114),
    ]:
        tmap = build_topic_map(data)
        if len(tmap) != expected_topics:
            errors.append(f"{skin_name}: expected {expected_topics} topics, got {len(tmap)}")

        seen_rids = set()
        for tid, t in tmap.items():
            w = t.get("widget")
            poles = t.get("poles") or []
            if w == "trilinear-line" and len(poles) > 3:
                errors.append(f"{skin_name}|{tid}: broken trilinear-line with {len(poles)} poles")
            if w == "diamond" and len(poles) != 4:
                errors.append(f"{skin_name}|{tid}: diamond with {len(poles)} poles")
            if w == "triangle" and len(poles) != 3:
                errors.append(f"{skin_name}|{tid}: triangle with {len(poles)} poles")
            if w == "xy-switchbox" and len(poles) != 2:
                errors.append(f"{skin_name}|{tid}: xy-switchbox with {len(poles)} poles")

            res = t.get("research") or {}
            if poles:
                pkeys = [p["key"] for p in poles]
                if set(pkeys) != set(res.keys()):
                    errors.append(f"{skin_name}|{tid}: pole/research key mismatch {pkeys} vs {list(res.keys())}")
                if isinstance(t.get("hovertip"), dict) and "poles" in t["hovertip"]:
                    if len(t["hovertip"]["poles"]) != len(poles):
                        errors.append(f"{skin_name}|{tid}: hovertip.poles length mismatch")

            for pk, rv in res.items():
                rl = rv.get("reasonList") or []
                if len(rl) < 2:
                    errors.append(f"{skin_name}|{tid}|{pk}: thin pole ({len(rl)} reasons)")
                seen_lt = False
                pat = re.compile(rf"^R:{re.escape(tid)}:{re.escape(pk)}#(LT)?\d+$")
                for r in rl:
                    rid = r["id"]
                    if rid in seen_rids:
                        errors.append(f"{skin_name}: duplicate rid {rid}")
                    seen_rids.add(rid)
                    if not pat.match(rid):
                        errors.append(f"{skin_name}|{tid}|{pk}: bad rid format {rid}")
                    if "#LT" in rid:
                        seen_lt = True
                    elif seen_lt:
                        errors.append(f"{skin_name}|{tid}|{pk}: canonical {rid} after #LT")
                    txt = r["text"]
                    for bad in ("Factual slip:", "Holder form:", "holder form:", "ground it:", "overreaches ("):
                        if bad in txt:
                            errors.append(f"{skin_name}|{tid}|{pk}: leaked editorial note '{bad}' in {rid}")
                if rv.get("reasons") != tile_reasons(rl):
                    # Allow untouched baseline strings whose original separator differs,
                    # only error if any reason text isn't contained in reasons
                    for r in rl:
                        if r["text"] not in rv.get("reasons", ""):
                            errors.append(f"{skin_name}|{tid}|{pk}: tiling mismatch for {r['id']}")

        # Check samples: zero dangling topic IDs and zero unknown pole keys
        for sk, sv in data["samples"].items():
            for tid, val in sv["payload"]["ratings"].items():
                if tid not in tmap:
                    errors.append(f"{skin_name} sample {sk}: dangling topic {tid}")
                    continue
                t = tmap[tid]
                valid_pkeys = set((t.get("research") or {}).keys())
                if isinstance(val, dict):
                    if "advocacy" in val or "receptivity" in val:
                        for flank in ("advocacy", "receptivity"):
                            fdict = val.get(flank) or {}
                            for k in fdict:
                                if k in ("intensity", "line", "self", "give", "receive", "x", "y"):
                                    continue
                                if k not in valid_pkeys:
                                    errors.append(f"{skin_name} sample {sk} {tid}.{flank}: unknown pole key {k}")
                    else:
                        for k in val:
                            if k in ("intensity", "line", "self", "give", "receive", "x", "y"):
                                continue
                            if k not in valid_pkeys:
                                errors.append(f"{skin_name} sample {sk} {tid}: unknown pole key {k}")

    if errors:
        print("SELF-AUDIT FAILED:")
        for e in errors[:40]:
            print("  -", e)
        sys.exit(1)


def update_freeze_and_record(snap23: dict, rec23: dict, quest: dict, fores: dict):
    summary = {}
    tombstoned_rids = []
    live_pole_keys = {}

    for skin_name, data in [("forescapades", fores), ("questcapades", quest)]:
        tmap = build_topic_map(data)
        old_snap_poles = copy.deepcopy(snap23["skins"][skin_name]["poles"])
        old_rec_poles = {
            k: v for k, v in rec23["poles"].items() if k.startswith(f"{skin_name}|")
        }

        new_snap_poles = {}
        new_rec_poles = {}
        n_poles = 0
        n_reasons = 0
        for tid, t in tmap.items():
            for pk, rv in (t.get("research") or {}).items():
                if not isinstance(rv, dict) or not isinstance(rv.get("reasons"), str):
                    continue
                n_poles += 1
                rl = rv["reasonList"]
                n_reasons += len(rl)
                new_snap_poles[f"{tid}|{pk}"] = sha256_str(rv["reasons"])
                new_rec_poles[f"{skin_name}|{tid}|{pk}"] = copy.deepcopy(rl)

        # Diff tracking
        added_s = sorted(set(new_snap_poles) - set(old_snap_poles))
        removed_s = sorted(set(old_snap_poles) - set(new_snap_poles))
        changed_s = sorted(
            k for k in set(new_snap_poles) & set(old_snap_poles)
            if new_snap_poles[k] != old_snap_poles[k]
        )

        # Collect tombstoned reason IDs (any baseline rid no longer live in this skin)
        old_rids = {
            r["id"] for rl in old_rec_poles.values() for r in rl
        }
        new_rids = {
            r["id"] for rl in new_rec_poles.values() for r in rl
        }
        retired_rids = sorted(old_rids - new_rids)
        tombstoned_rids.extend(retired_rids)

        # Replace ONLY this skin's entries in snap23 and rec23
        snap23["skins"][skin_name]["poles"] = new_snap_poles
        for k in list(rec23["poles"].keys()):
            if k.startswith(f"{skin_name}|"):
                del rec23["poles"][k]
        rec23["poles"].update(new_rec_poles)
        rec23["skins"][skin_name] = {"poles": n_poles, "reasons": n_reasons}
        live_pole_keys[skin_name] = set(new_rec_poles.keys())

        summary[skin_name] = {
            "before": {"poles": len(old_snap_poles), "reasons": sum(len(v) for v in old_rec_poles.values())},
            "after": {"poles": n_poles, "reasons": n_reasons},
            "addedPoles": added_s,
            "removedPoles": removed_s,
            "changedPoles": changed_s,
            "retiredReasonIdsCount": len(retired_rids),
        }

    # Prune orphaned flags for poles removed by this pass in forescapades/questcapades only
    removed_by_skin = {
        sk: set(summary[sk]["removedPoles"]) for sk in ("forescapades", "questcapades")
    }
    old_flags = rec23.get("flags") or []
    kept_flags = []
    dropped_flags = 0
    for fl in old_flags:
        if isinstance(fl, dict) and fl.get("skin") in removed_by_skin:
            if fl.get("pole") in removed_by_skin[fl["skin"]]:
                dropped_flags += 1
                continue
        kept_flags.append(fl)
    rec23["flags"] = kept_flags

    total_poles_23 = sum(v["poles"] for v in rec23["skins"].values())
    total_reasons_23 = sum(v["reasons"] for v in rec23["skins"].values())

    rec23["foresQuestBatch2Integration20261217"] = {
        "date": "2026-12-17",
        "author": "Gemineigh (Gemini)",
        "plan": "docs/collaboration/RESEARCH/2026-12-16-gemineigh-fores-quest-geometry-migration-plan.md",
        "authority": "Owner affirmed Batch 2 validation (2026-12-16) and cleared plan gate ('approve', 2026-12-17); YoBiche YOBICHE-2026-12-17-FORES-QUEST-PLAN-CLEARED; Clawdia CLAWDIA-2026-12-17-BATCH2-RULINGS.",
        "retiredTopics": D.FORES_RETIRED_IDS,
        "newSplitTopics": [s["topic"]["id"] for s in D.FORES_NEW_SPLITS],
        "archivedSampleTopics": {
            "questcapades": D.QUEST_ARCHIVED_IDS,
            "forescapades": D.FORES_ARCHIVED_IDS,
        },
        "tombstonedReasonIds": tombstoned_rids,
        "flagsDroppedForRemovedPoles": dropped_flags,
        "summary": summary,
        "totals23": {"poles": total_poles_23, "reasons": total_reasons_23},
    }

    return summary, dropped_flags, total_poles_23, total_reasons_23


def main():
    quest = git_show_json("app/data/skins/questcapades.json")
    fores = git_show_json("app/data/skins/forescapades.json")
    snap23 = git_show_json("docs/collaboration/RESEARCH/2026-12-06-clawdia-reasonlist23-freeze-snapshot.json")
    rec23 = git_show_json("docs/collaboration/RESEARCH/2026-12-06-clawdia-reasonlist23-reconciliation-record.json")

    q_before = count_skin_stats(quest)
    f_before = count_skin_stats(fores)

    q_sample_removed = apply_quest(quest)
    archived_xfo0005, f_sample_removed = apply_fores(fores)

    self_audit(quest, fores)

    q_after = count_skin_stats(quest)
    f_after = count_skin_stats(fores)

    summary, dropped_flags, total_poles_23, total_reasons_23 = update_freeze_and_record(
        snap23, rec23, quest, fores
    )

    # Write outputs cleanly
    QUEST_PATH.write_text(json.dumps(quest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    FORES_PATH.write_text(json.dumps(fores, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    SNAP23_PATH.write_text(json.dumps(snap23, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    REC23_PATH.write_text(json.dumps(rec23, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    (OUT_DIR / "archived_xfo0005_seven_spheres.json").write_text(
        json.dumps(archived_xfo0005, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    log = {
        "date": "2026-12-17",
        "author": "Gemineigh (Gemini)",
        "questcapades": {
            "before": {"topics": q_before[0], "poles": q_before[1], "reasons": q_before[2]},
            "after": {"topics": q_after[0], "poles": q_after[1], "reasons": q_after[2]},
            "md5": md5_file(QUEST_PATH),
            "samplesUpdated": len(q_sample_removed),
            "archivedIds": D.QUEST_ARCHIVED_IDS,
        },
        "forescapades": {
            "before": {"topics": f_before[0], "poles": f_before[1], "reasons": f_before[2]},
            "after": {"topics": f_after[0], "poles": f_after[1], "reasons": f_after[2]},
            "md5": md5_file(FORES_PATH),
            "samplesUpdated": len(f_sample_removed),
            "archivedIds": D.FORES_ARCHIVED_IDS,
            "retiredIds": D.FORES_RETIRED_IDS,
            "newSplitIds": [s["topic"]["id"] for s in D.FORES_NEW_SPLITS],
        },
        "reasonlist23": {
            "totalPoles23": total_poles_23,
            "totalReasons23": total_reasons_23,
            "flagsDroppedForRemovedPoles": dropped_flags,
        },
        "summary": summary,
    }
    (OUT_DIR / "apply_log.json").write_text(
        json.dumps(log, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    print("APPLIED & SELF-AUDITED SUCCESSFULLY:")
    print(f"  Questcapades: topics {q_before[0]}->{q_after[0]}, poles {q_before[1]}->{q_after[1]}, reasons {q_before[2]}->{q_after[2]}, MD5={log['questcapades']['md5']}")
    print(f"  Forescapades: topics {f_before[0]}->{f_after[0]}, poles {f_before[1]}->{f_after[1]}, reasons {f_before[2]}->{f_after[2]}, MD5={log['forescapades']['md5']}")
    print(f"  23-skin totals: poles={total_poles_23}, reasons={total_reasons_23}, dropped_flags={dropped_flags}")


if __name__ == "__main__":
    main()
