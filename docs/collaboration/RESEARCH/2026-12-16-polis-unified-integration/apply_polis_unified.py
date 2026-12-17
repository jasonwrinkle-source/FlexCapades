#!/usr/bin/env python3
"""Apply the unified Poliscapades grounding + geometry integration pass
(2026-12-16, owner-affirmed).

Idempotent: reads untouched baseline app/data/skins/poliscapades.json from
git HEAD (or current file if HEAD matches), applies Stage 1 (all 1,143 reason
grounding verdicts, 202 verified statistics, 1 move fix) and Stage 2 (Batch A,
additive expansions, triangle un-flattenings, 15 Batch B re-poles, 3 Batch C
merges retiring xpo0098/xpo0022/xpo0102, and 10 Batch C splits/refocuses
creating xpo0112-xpo0120), migrates all 51 sample profiles cleanly, updates
the freeze snapshot and reconciliation record for Polis only, and runs a
comprehensive programmatic self-audit.
"""

import copy
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from polis_geometry_data import (  # noqa: E402
    ADDITIVE_UPDATES,
    ARCHIVE_SAMPLE_RATINGS,
    BATCH_A_EDITS,
    MERGE_UPDATES,
    REPOLE_UPDATES,
    RETIRED_TOPIC_IDS,
    SPLIT_AND_REFOCUS,
    UNFLATTEN_TRIANGLE,
)

SKIN_PATH = ROOT / "app/data/skins/poliscapades.json"
GROUNDING_PATH = HERE / "grounding_edits.json"
SNAPSHOT_PATH = ROOT / "docs/collaboration/RESEARCH/2026-12-06-clawdia-reasonlist-freeze-snapshot.json"
RECORD_PATH = ROOT / "docs/collaboration/RESEARCH/2026-12-06-clawdia-reasonlist-reconciliation-record.json"


def load_git_head_json(rel_path: str):
    raw = subprocess.check_output(["git", "show", f"HEAD:{rel_path}"], cwd=ROOT, text=True)
    return json.loads(raw)


def iter_topic_lists(data):
    """Yield every list of topic dicts across categories and subcategories."""
    for cat in data["categories"]:
        if "topics" in cat and isinstance(cat["topics"], list):
            yield cat["topics"]
        for sc in cat.get("subcategories", []):
            if "topics" in sc and isinstance(sc["topics"], list):
                yield sc["topics"]


def build_topic_map(data):
    m = {}
    for tl in iter_topic_lists(data):
        for t in tl:
            m[t["id"]] = t
    return m


def next_reason_num(reason_list):
    mx = 0
    for r in reason_list:
        mx = max(mx, int(r["id"].rsplit("#", 1)[1]))
    return mx + 1


def make_reason_list(tid, pk, texts, start_idx=1):
    out = []
    for i, txt in enumerate(texts, start_idx):
        clean = txt.strip()
        assert clean, f"Empty reason text for {tid}|{pk}#{i}"
        out.append({"id": f"R:{tid}:{pk}#{i}", "text": clean, "source": "research"})
    return out


def rebuild_reasons_prose(reason_list):
    return "; ".join(r["text"] for r in reason_list)


def sync_hovertip_pole(topic, idx, hover_label=None, hover_text=None):
    ht = topic.setdefault("hovertip", {})
    hp = ht.setdefault("poles", [])
    while len(hp) <= idx:
        hp.append({"label": "", "text": ""})
    if hover_label is not None:
        hp[idx]["label"] = hover_label
    if hover_text is not None:
        hp[idx]["text"] = hover_text


def build_pole_from_spec(target_tid, spec, stage1_topics, default_src_tid, tombstones):
    """Return (pole_decl, hover_decl, research_dict, reused_ids_set)."""
    keep_from = spec.get("keep_from")
    src_tid = src_pk = None
    src_pole = None
    if keep_from is not None:
        if isinstance(keep_from, tuple):
            src_tid, src_pk = keep_from
        else:
            src_tid, src_pk = default_src_tid, keep_from
        src_pole = stage1_topics[src_tid]["research"][src_pk]

    new_pk = spec["key"]
    reused_ids = set()

    if "reasons" in spec:
        reason_list = make_reason_list(target_tid, new_pk, spec["reasons"], start_idx=1)
    else:
        assert src_pole is not None, f"{target_tid}|{new_pk} missing both keep_from and reasons"
        if src_tid == target_tid and src_pk == new_pk:
            reason_list = copy.deepcopy(src_pole["reasonList"])
            reused_ids.update(r["id"] for r in reason_list)
        else:
            texts = [r["text"] for r in src_pole["reasonList"]]
            reason_list = make_reason_list(target_tid, new_pk, texts, start_idx=1)

    if "append_from" in spec:
        nxt = next_reason_num(reason_list)
        existing_norm = {r["text"].strip().rstrip(".").lower() for r in reason_list}
        for a_tid, a_pk, indices in spec["append_from"]:
            a_list = stage1_topics[a_tid]["research"][a_pk]["reasonList"]
            for idx in indices:
                txt = a_list[idx]["text"].strip()
                norm = txt.rstrip(".").lower()
                if norm in existing_norm:
                    continue
                existing_norm.add(norm)
                reason_list.append({
                    "id": f"R:{target_tid}:{new_pk}#{nxt}",
                    "text": txt,
                    "source": "research",
                })
                nxt += 1

    statistic = spec.get("statistic")
    if not statistic:
        assert src_pole is not None and src_pole.get("statistic"), (
            f"Missing statistic for {target_tid}|{new_pk}"
        )
        statistic = src_pole["statistic"]

    move = spec.get("move")
    if not move:
        assert src_pole is not None and src_pole.get("move"), (
            f"Missing move for {target_tid}|{new_pk}"
        )
        move = src_pole["move"]

    pole_decl = {"key": new_pk, "label": spec["label"]}
    hover_decl = {"label": spec["hover_label"], "text": spec["hover_text"]}
    research_dict = {
        "reasons": rebuild_reasons_prose(reason_list),
        "reasonList": reason_list,
        "statistic": statistic.strip(),
        "move": move.strip(),
    }
    return pole_decl, hover_decl, research_dict, reused_ids


def apply_poles_spec_to_topic(topic, cfg, stage1_topics, tombstones, reason_note):
    tid = topic["id"]
    if "name" in cfg:
        topic["name"] = cfg["name"]
    if "widget" in cfg:
        topic["widget"] = cfg["widget"]
    if "archetype" in cfg:
        topic["archetype"] = cfg["archetype"]
    if cfg.get("remove_type"):
        topic.pop("type", None)
    if "question" in cfg:
        topic["question"] = cfg["question"]
    if "hovertip_issue" in cfg:
        topic.setdefault("hovertip", {})["issue"] = cfg["hovertip_issue"]

    old_ids = {}
    if tid in stage1_topics:
        for old_pk, old_pole in stage1_topics[tid]["research"].items():
            for r in old_pole["reasonList"]:
                old_ids[r["id"]] = f"{tid}|{old_pk}"

    new_poles = []
    new_hover_poles = []
    new_research = {}
    reused_all = set()

    for spec in cfg["poles_spec"]:
        p_decl, h_decl, r_dict, reused = build_pole_from_spec(
            tid, spec, stage1_topics, tid, tombstones
        )
        new_poles.append(p_decl)
        new_hover_poles.append(h_decl)
        new_research[spec["key"]] = r_dict
        reused_all.update(reused)

    topic["poles"] = new_poles
    topic.setdefault("hovertip", {})["poles"] = new_hover_poles
    topic["research"] = new_research

    for rid, old_pole_key in old_ids.items():
        if rid not in reused_all:
            tombstones.append({
                "id": rid,
                "pole": old_pole_key,
                "verdict": "retire",
                "rationale": f"Polis unified integration (2026-12-16): {reason_note}",
            })


def main():
    # Always start from clean git HEAD baseline for idempotency
    data = load_git_head_json("app/data/skins/poliscapades.json")
    snapshot = load_git_head_json(
        "docs/collaboration/RESEARCH/2026-12-06-clawdia-reasonlist-freeze-snapshot.json"
    )
    record = load_git_head_json(
        "docs/collaboration/RESEARCH/2026-12-06-clawdia-reasonlist-reconciliation-record.json"
    )
    grounding = json.loads(GROUNDING_PATH.read_text(encoding="utf-8"))

    tombstones = []
    seen_stage1_reasons = 0
    stage1_counts = {"keep": 0, "framing": 0, "rewrite": 0, "retire": 0}
    stat_updates_applied = 0
    move_updates_applied = 0

    # ------------------------------------------------------------------
    # STAGE 1: Grounding across all 111 topics / 333 poles / 1,143 reasons
    # ------------------------------------------------------------------
    topic_map = build_topic_map(data)
    assert len(topic_map) == 111, f"Expected 111 baseline topics, got {len(topic_map)}"

    for tid, topic in topic_map.items():
        for pk, pole in topic.get("research", {}).items():
            new_rl = []
            for r in pole["reasonList"]:
                seen_stage1_reasons += 1
                rid = r["id"]
                v = grounding["reasons"].get(rid)
                assert v is not None, f"Missing grounding verdict for {rid}"
                dec = v["decision"]
                stage1_counts[dec] += 1
                if dec == "keep":
                    new_rl.append(copy.deepcopy(r))
                elif dec in ("framing", "rewrite"):
                    updated = copy.deepcopy(r)
                    updated["text"] = v["text"].strip()
                    new_rl.append(updated)
                elif dec == "retire":
                    tombstones.append({
                        "id": rid,
                        "pole": f"{tid}|{pk}",
                        "verdict": "retire",
                        "rationale": "Polis grounding integration (2026-12-16): retired per owner-approved Slice 1-7B-2 verdict.",
                    })
                else:
                    raise ValueError(f"Unknown decision {dec} for {rid}")
            pole["reasonList"] = new_rl
            pole["reasons"] = rebuild_reasons_prose(new_rl)

            pkey = f"{tid}|{pk}"
            if pkey in grounding["statistics"]:
                pole["statistic"] = grounding["statistics"][pkey].strip()
                stat_updates_applied += 1
            if pkey in grounding["moves"]:
                pole["move"] = grounding["moves"][pkey].strip()
                move_updates_applied += 1

    assert seen_stage1_reasons == 1143, f"Expected 1143 Stage-1 reasons, saw {seen_stage1_reasons}"
    assert stat_updates_applied == len(grounding["statistics"]), (
        f"Applied {stat_updates_applied} stats != {len(grounding['statistics'])}"
    )
    assert move_updates_applied == len(grounding["moves"]), (
        f"Applied {move_updates_applied} moves != {len(grounding['moves'])}"
    )

    # Snapshot Stage-1 state before Stage-2 geometry operations
    stage1_topics = {tid: copy.deepcopy(t) for tid, t in topic_map.items()}

    # ------------------------------------------------------------------
    # STAGE 2.1: Batch A editorial anchors (5 topics, zero rating moves)
    # ------------------------------------------------------------------
    for tid, cfg in BATCH_A_EDITS.items():
        topic = topic_map[tid]
        if "question" in cfg:
            topic["question"] = cfg["question"]
        if "hovertip_issue" in cfg:
            topic["hovertip"]["issue"] = cfg["hovertip_issue"]
        for pk, new_label in cfg.get("pole_label_updates", {}).items():
            matched = False
            for p in topic["poles"]:
                if p["key"] == pk:
                    p["label"] = new_label
                    matched = True
            assert matched, f"Batch A pole key {tid}|{pk} not found"
        for old_hlabel, new_htext in cfg.get("hovertip_pole_updates", {}).items():
            matched = False
            for hp in topic["hovertip"]["poles"]:
                if hp["label"] == old_hlabel:
                    hp["text"] = new_htext
                    matched = True
            assert matched, f"Batch A hovertip label '{old_hlabel}' not found on {tid}"

    # ------------------------------------------------------------------
    # STAGE 2.2: Additive updates (8 topics, existing pole keys preserved)
    # ------------------------------------------------------------------
    for tid, cfg in ADDITIVE_UPDATES.items():
        topic = topic_map[tid]
        if "name" in cfg:
            topic["name"] = cfg["name"]
        if "widget" in cfg:
            topic["widget"] = cfg["widget"]
        if "archetype" in cfg:
            topic["archetype"] = cfg["archetype"]
        if cfg.get("remove_type"):
            topic.pop("type", None)
        if "question" in cfg:
            topic["question"] = cfg["question"]
        if "hovertip_issue" in cfg:
            topic["hovertip"]["issue"] = cfg["hovertip_issue"]

        for pk, upd in cfg.get("existing_pole_updates", {}).items():
            idx = next((i for i, p in enumerate(topic["poles"]) if p["key"] == pk), None)
            assert idx is not None, f"Additive existing pole {tid}|{pk} not found"
            if "label" in upd:
                topic["poles"][idx]["label"] = upd["label"]
            sync_hovertip_pole(
                topic,
                idx,
                hover_label=upd.get("hover_label"),
                hover_text=upd.get("hover_text"),
            )
            if "move" in upd:
                topic["research"][pk]["move"] = upd["move"].strip()

        for new_p in cfg.get("add_poles", []):
            pk = new_p["key"]
            assert pk not in topic["research"], f"Duplicate additive pole {tid}|{pk}"
            topic["poles"].append({"key": pk, "label": new_p["label"]})
            topic["hovertip"]["poles"].append({
                "label": new_p["hover_label"],
                "text": new_p["hover_text"],
            })
            rl = make_reason_list(tid, pk, new_p["reasons"], start_idx=1)
            topic["research"][pk] = {
                "reasons": rebuild_reasons_prose(rl),
                "reasonList": rl,
                "statistic": new_p["statistic"].strip(),
                "move": new_p["move"].strip(),
            }

    # ------------------------------------------------------------------
    # STAGE 2.3: Un-flatten trilinear-line -> triangle (3 topics)
    # ------------------------------------------------------------------
    for tid, cfg in UNFLATTEN_TRIANGLE.items():
        topic = topic_map[tid]
        topic["widget"] = cfg["widget"]
        topic["archetype"] = cfg["archetype"]
        if "question" in cfg:
            topic["question"] = cfg["question"]
        if "hovertip_issue" in cfg:
            topic["hovertip"]["issue"] = cfg["hovertip_issue"]
        for pk, upd in cfg.get("pole_updates", {}).items():
            idx = next((i for i, p in enumerate(topic["poles"]) if p["key"] == pk), None)
            assert idx is not None, f"Unflatten pole {tid}|{pk} not found"
            if "label" in upd:
                topic["poles"][idx]["label"] = upd["label"]
            sync_hovertip_pole(
                topic,
                idx,
                hover_label=upd.get("hover_label"),
                hover_text=upd.get("hover_text"),
            )

    # ------------------------------------------------------------------
    # STAGE 2.4: 15 Batch B re-poles / sharpenings
    # ------------------------------------------------------------------
    for tid, cfg in REPOLE_UPDATES.items():
        topic = topic_map[tid]
        apply_poles_spec_to_topic(
            topic,
            cfg,
            stage1_topics,
            tombstones,
            reason_note=f"pole replaced or rewritten during Batch B re-poling of {tid}.",
        )

    # ------------------------------------------------------------------
    # STAGE 2.5: 3 Batch C merges (retiring xpo0098, xpo0022, xpo0102)
    # ------------------------------------------------------------------
    for tid, cfg in MERGE_UPDATES.items():
        topic = topic_map[tid]
        merged_from = cfg["merged_from"]
        if cfg.get("preserve_existing_ratings"):
            # xpo0089 keeps its 3 existing poles & reason IDs verbatim,
            # appending unique economic-rivalry reasons from xpo0022.
            topic["name"] = cfg["name"]
            topic["widget"] = cfg["widget"]
            topic["archetype"] = cfg["archetype"]
            topic["question"] = cfg["question"]
            topic["hovertip"]["issue"] = cfg["hovertip_issue"]
            for dst_pk, appends in cfg["append_reasons_to_existing"].items():
                dst_pole = topic["research"][dst_pk]
                nxt = next_reason_num(dst_pole["reasonList"])
                existing_norm = {
                    r["text"].strip().rstrip(".").lower() for r in dst_pole["reasonList"]
                }
                for a_tid, a_pk, indices in appends:
                    a_list = stage1_topics[a_tid]["research"][a_pk]["reasonList"]
                    for idx in indices:
                        txt = a_list[idx]["text"].strip()
                        norm = txt.rstrip(".").lower()
                        if norm in existing_norm:
                            continue
                        existing_norm.add(norm)
                        dst_pole["reasonList"].append({
                            "id": f"R:{tid}:{dst_pk}#{nxt}",
                            "text": txt,
                            "source": "research",
                        })
                        nxt += 1
                dst_pole["reasons"] = rebuild_reasons_prose(dst_pole["reasonList"])
        else:
            apply_poles_spec_to_topic(
                topic,
                cfg,
                stage1_topics,
                tombstones,
                reason_note=f"merged {merged_from} into {tid} as 4-pole diamond.",
            )

        # Tombstone all Stage-1 reason IDs from the retired merged_from topic
        for old_pk, old_pole in stage1_topics[merged_from]["research"].items():
            for r in old_pole["reasonList"]:
                tombstones.append({
                    "id": r["id"],
                    "pole": f"{merged_from}|{old_pk}",
                    "verdict": "retire",
                    "rationale": f"Polis unified integration (2026-12-16): topic {merged_from} retired and merged into {tid}.",
                })

    # Remove retired topics from category/subcategory lists
    removed_topics = set()
    for tl in iter_topic_lists(data):
        before = len(tl)
        tl[:] = [t for t in tl if t["id"] not in RETIRED_TOPIC_IDS]
        if len(tl) != before:
            pass
    for tid in RETIRED_TOPIC_IDS:
        assert tid not in build_topic_map(data), f"Failed to remove retired topic {tid}"
        removed_topics.add(tid)

    # ------------------------------------------------------------------
    # STAGE 2.6: 10 Batch C splits & refocuses (creating xpo0112-xpo0120)
    # ------------------------------------------------------------------
    added_topic_ids = []
    for parent_tid, cfg in SPLIT_AND_REFOCUS.items():
        parent_topic = topic_map[parent_tid]
        apply_poles_spec_to_topic(
            parent_topic,
            cfg["update_parent"],
            stage1_topics,
            tombstones,
            reason_note=f"Batch C split/refocus of {parent_tid}.",
        )
        succ_cfg = cfg.get("new_successor")
        if succ_cfg is not None:
            new_tid = succ_cfg["id"]
            new_topic = {
                "id": new_tid,
                "name": succ_cfg["name"],
                "glyph": succ_cfg["glyph"],
                "glyphLabel": succ_cfg["glyphLabel"],
                "widget": succ_cfg["widget"],
                "archetype": succ_cfg["archetype"],
                "question": succ_cfg["question"],
                "poles": [],
                "hovertip": {"issue": succ_cfg["hovertip_issue"], "poles": []},
                "research": {},
                "communities": copy.deepcopy(parent_topic.get("communities", [])),
                "risk": copy.deepcopy(parent_topic.get("risk", "low")),
                "source": copy.deepcopy(parent_topic.get("source", "poliscapades")),
            }
            apply_poles_spec_to_topic(
                new_topic,
                succ_cfg,
                stage1_topics,
                tombstones,
                reason_note=f"Batch C split successor {new_tid} from {parent_tid}.",
            )
            # Insert immediately after parent_topic in its exact container
            inserted = False
            for tl in iter_topic_lists(data):
                for idx, t in enumerate(tl):
                    if t["id"] == parent_tid:
                        tl.insert(idx + 1, new_topic)
                        inserted = True
                        break
                if inserted:
                    break
            assert inserted, f"Could not find container for parent {parent_tid}"
            added_topic_ids.append(new_tid)

    # ------------------------------------------------------------------
    # STAGE 2.7: Migrate all 51 sample profiles cleanly
    # ------------------------------------------------------------------
    live_topics = build_topic_map(data)
    archived_ratings_removed = 0
    samples_updated = 0
    for sample_id, sample in data.get("samples", {}).items():
        ratings = sample.get("payload", {}).get("ratings", {})
        for tid in list(ratings.keys()):
            if tid in ARCHIVE_SAMPLE_RATINGS:
                del ratings[tid]
                archived_ratings_removed += 1
        sample["count"] = len(ratings)
        samples_updated += 1
        # Verify every remaining sample rating references a live topic & valid pole keys
        for tid, rating in ratings.items():
            assert tid in live_topics, f"Sample {sample_id} references unknown topic {tid}"
            live_pkeys = {p["key"] for p in live_topics[tid]["poles"]}
            if isinstance(rating, dict):
                for side in ("advocacy", "receptivity"):
                    side_map = rating.get(side)
                    if isinstance(side_map, dict):
                        for k in side_map.keys():
                            if k in ("intensity", "line"):
                                continue
                            assert k in live_pkeys, (
                                f"Sample {sample_id} topic {tid} {side} key '{k}' not in live poles {sorted(live_pkeys)}"
                            )

    # ------------------------------------------------------------------
    # STAGE 3: Programmatic self-audit of live poliscapades.json
    # ------------------------------------------------------------------
    assert len(live_topics) == 117, f"Expected 117 live topics, got {len(live_topics)}"
    assert sorted(added_topic_ids) == [f"xpo0{n}" for n in range(112, 121)]

    live_poles_count = 0
    live_reasons_count = 0
    seen_reason_ids = set()
    thin_poles = []
    missing_stat_poles = []
    broken_trilinear = []

    new_polis_snapshot_poles = {}
    new_polis_record_poles = {}

    for tid, topic in live_topics.items():
        declared_pkeys = [p["key"] for p in topic["poles"]]
        research_pkeys = list(topic["research"].keys())
        assert declared_pkeys == research_pkeys, (
            f"{tid}: declared poles {declared_pkeys} != research poles {research_pkeys}"
        )
        assert len(topic["hovertip"]["poles"]) == len(declared_pkeys), (
            f"{tid}: hovertip poles len {len(topic['hovertip']['poles'])} != {len(declared_pkeys)}"
        )
        if topic.get("widget") == "trilinear-line" and len(declared_pkeys) not in (2, 3):
            broken_trilinear.append((tid, len(declared_pkeys)))
        if topic.get("widget") == "triangle" and len(declared_pkeys) != 3:
            raise AssertionError(f"{tid}: triangle has {len(declared_pkeys)} poles")
        if topic.get("widget") == "diamond" and len(declared_pkeys) != 4:
            raise AssertionError(f"{tid}: diamond has {len(declared_pkeys)} poles")
        if topic.get("widget") == "star-radar" and len(declared_pkeys) != 5:
            raise AssertionError(f"{tid}: star-radar has {len(declared_pkeys)} poles")
        if len(declared_pkeys) > 1 and topic.get("type") == "single":
            raise AssertionError(f"{tid}: multi-pole topic still carries type='single'")

        for pk in declared_pkeys:
            live_poles_count += 1
            pole = topic["research"][pk]
            rl = pole["reasonList"]
            if len(rl) < 2:
                thin_poles.append(f"{tid}|{pk} ({len(rl)})")
            if not pole.get("statistic") or "No reliable statistic found" in pole["statistic"]:
                missing_stat_poles.append(f"{tid}|{pk}")
            assert pole.get("move") and pole["move"].strip(), f"{tid}|{pk} missing move"
            assert pole["reasons"] == rebuild_reasons_prose(rl), f"{tid}|{pk} prose mismatch"

            for r in rl:
                live_reasons_count += 1
                rid = r["id"]
                assert re.fullmatch(rf"R:{re.escape(tid)}:{re.escape(pk)}#\d+", rid), (
                    f"Malformed reason id {rid}"
                )
                assert rid not in seen_reason_ids, f"Duplicate reason id {rid}"
                assert r.get("source") == "research", f"{rid} bad source"
                assert set(r.keys()) <= {"id", "text", "source", "weighable"}, f"{rid} extra keys"
                seen_reason_ids.add(rid)

            key = f"{tid}|{pk}"
            new_polis_snapshot_poles[key] = hashlib.sha256(
                pole["reasons"].encode("utf-8")
            ).hexdigest()
            new_polis_record_poles[key] = copy.deepcopy(rl)

    assert not thin_poles, f"Thin poles (<2 reasons): {thin_poles}"
    assert not missing_stat_poles, f"Missing/placeholder stats: {missing_stat_poles}"
    assert not broken_trilinear, f"Broken trilinear-line: {broken_trilinear}"

    # ------------------------------------------------------------------
    # STAGE 4: Write poliscapades.json, freeze snapshot, reconciliation record
    # ------------------------------------------------------------------
    SKIN_PATH.write_text(
        json.dumps(data, separators=(",", ":"), ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    skin_md5 = hashlib.md5(SKIN_PATH.read_bytes()).hexdigest()

    # Update freeze snapshot (Polis only; Sex untouched)
    snapshot["skins"]["poliscapades"]["poles"] = dict(sorted(new_polis_snapshot_poles.items()))
    SNAPSHOT_PATH.write_text(json.dumps(snapshot, indent=1) + "\n", encoding="utf-8")

    # Update reconciliation record (Polis only; Sex untouched)
    sex_poles = {k: v for k, v in record["poles"].items() if not k.startswith("xpo")}
    merged_poles = {}
    for k in sorted(new_polis_record_poles.keys()):
        merged_poles[k] = new_polis_record_poles[k]
    for k, v in sex_poles.items():
        merged_poles[k] = v
    record["poles"] = merged_poles

    # Reconcile record["added"] for Polis so tests/taxonomy-integration.test.cjs
    # numbering check (n > list.length - addedHere && ids.has(id)) stays 100% green:
    # move any Polis added entries whose pole was removed/renamed or whose count
    # shifted (from retirements/rewrites) into stage1AddedSuperseded.
    superseded_added = {}
    new_added = {}
    for k, alist in record.get("added", {}).items():
        if not k.startswith("xpo"):
            new_added[k] = alist
            continue
        if k not in new_polis_record_poles:
            superseded_added[k] = [r["id"] for r in alist]
            continue
        live_list = new_polis_record_poles[k]
        live_ids = {r["id"] for r in live_list}
        surviving = [r for r in alist if r["id"] in live_ids]
        old_count = len(live_list) - len(surviving)
        valid_numbering = all(int(r["id"].rsplit("#", 1)[1]) > old_count for r in surviving)
        if surviving and len(surviving) == len(alist) and valid_numbering:
            # Also sync text to live text if framing/rewrite updated it
            live_by_id = {r["id"]: r for r in live_list}
            new_added[k] = [copy.deepcopy(live_by_id[r["id"]]) for r in surviving]
        else:
            superseded_added[k] = [r["id"] for r in alist]
    record["added"] = new_added

    # Deduplicate and append Polis tombstones (keeping all existing Sex tombstones)
    existing_tomb_ids = {t["id"] for t in record.get("tombstoned", [])}
    added_tombstones = 0
    for t in tombstones:
        if t["id"] not in existing_tomb_ids and t["id"] not in seen_reason_ids:
            record.setdefault("tombstoned", []).append(t)
            existing_tomb_ids.add(t["id"])
            added_tombstones += 1

    record["polisUnifiedIntegration20261216"] = {
        "date": "2026-12-16",
        "authority": (
            "Owner approval (Jason, 2026-12-16 22:57 CST 'affirm recomendations'): "
            "unified Poliscapades grounding (Slices 1-7B-2: 111/111 topics, 333/333 poles, "
            "1,143/1,143 reasons) + held Batch 2 labels/Ostrom + approved Batch A/B/C geometry "
            "migration (Option 1)."
        ),
        "before": {"topics": 111, "poles": 333, "reasons": 1143},
        "after": {
            "topics": len(live_topics),
            "poles": live_poles_count,
            "reasons": live_reasons_count,
        },
        "stage1Grounding": {
            "verdicts": stage1_counts,
            "statisticsUpdated": stat_updates_applied,
            "movesFixed": move_updates_applied,
        },
        "geometry": {
            "batchAEditorial": sorted(BATCH_A_EDITS.keys()),
            "additiveExpansions": sorted(ADDITIVE_UPDATES.keys()),
            "unflattenedTriangles": sorted(UNFLATTEN_TRIANGLE.keys()),
            "batchBRepoles": sorted(REPOLE_UPDATES.keys()),
            "mergedSurvivors": sorted(MERGE_UPDATES.keys()),
            "retiredTopics": sorted(RETIRED_TOPIC_IDS),
            "splitAndRefocusedParents": sorted(SPLIT_AND_REFOCUS.keys()),
            "addedTopics": sorted(added_topic_ids),
            "archivedSampleRatingTopics": sorted(ARCHIVE_SAMPLE_RATINGS),
            "sampleRatingsRemovedAcross51Samples": archived_ratings_removed,
        },
        "tombstonesAdded": added_tombstones,
        "stage1AddedSupersededCount": len(superseded_added),
        "stage1AddedSuperseded": superseded_added,
        "skinMd5": skin_md5,
    }
    RECORD_PATH.write_text(json.dumps(record, indent=1) + "\n", encoding="utf-8")

    print("SUCCESS: Unified Poliscapades integration applied and self-audited!")
    print(f"  Topics: 111 -> {len(live_topics)} (-3 retired, +9 splits)")
    print(f"  Poles:  333 -> {live_poles_count}")
    print(f"  Reasons: 1143 -> {live_reasons_count}")
    print(f"  Stage-1 verdicts: {stage1_counts}, stats={stat_updates_applied}, moves={move_updates_applied}")
    print(f"  Tombstones added: {added_tombstones}")
    print(f"  Superseded Stage-1 added keys: {len(superseded_added)}")
    print(f"  Samples updated: {samples_updated} ({archived_ratings_removed} archived ratings removed)")
    print(f"  poliscapades.json MD5: {skin_md5}")


if __name__ == "__main__":
    main()
