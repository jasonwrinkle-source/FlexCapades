#!/usr/bin/env python3
"""Stage-1 taxonomy integration: apply/validate the accepted reasonList split.

The accepted mapping is the 2026-12-03 split (1,063 poles -> 2,168 reasons).
This tool is deliberately narrow: it inserts that mapping under
research[pole].reasonList, applies the unambiguous approved display renames,
and validates structure, provenance, copy parity, sample-rating resolution,
and (when a base ref is supplied) rating/topic/pole invariance.

It also reports source-text drift between the accepted split and the current
research.reasons strings. Drift is a merge gate, not something this tool
silently rewrites: enrichment appended/rewrote some reasons after the split.
Use --strict-source to make drift a failing validation.
"""

from __future__ import annotations

import argparse
import copy
import hashlib
import json
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
MAPPING = ROOT / "docs/collaboration/RESEARCH/2026-12-03-clawdia-reason-split.json"
FLEX_COPIES = [
    "app/data/skins/{skin}.json",
    "site-tree/public_html/hosted/data/skins/{skin}.json",
    "site-tree/public_html/qa/data/skins/{skin}.json",
]
REASON_SKINS = ("poliscapades", "sexcapades")
EXPECTED = {
    "poliscapades": (333, 708),
    "sexcapades": (730, 1460),
}
RENAMES = {
    "techcapades": {"xte0006": "Safety vs. Freedom"},
    "nouscapades": {
        "xno0002": "Cognitive light cone: a being’s capacity",
        "xno0046": "Is the light cone a good measure of a self?",
    },
    "vocapades": {
        "xvo0003": "Effort: push or pace",
        "xvo0004": "Drive: contentment or ambition",
    },
    "theoricapades": {
        "xth0001": "Foundations of Mathematics: schools",
        "xth0002": "Foundations: formal frameworks",
        "xth0004": "Mathematics: discovered or invented",
        "xth0005": "Mathematical universe: reality or mind",
    },
}
EDITED_SKINS = tuple(dict.fromkeys((*REASON_SKINS, *RENAMES)))


def load_json(path: pathlib.Path):
    return json.loads(path.read_text(encoding="utf-8"))


def dump_json(path: pathlib.Path, data) -> None:
    # Production skin copies are compact UTF-8 JSON plus a trailing newline;
    # this round-trips byte-identically before edits.
    path.write_text(
        json.dumps(data, separators=(",", ":"), ensure_ascii=False) + "\n",
        encoding="utf-8",
    )


def topic_index(data):
    topics = {}

    def walk(node):
        if isinstance(node, dict):
            if "id" in node and ("name" in node or "poles" in node or "research" in node):
                topics.setdefault(node["id"], node)
            for value in node.values():
                walk(value)
        elif isinstance(node, list):
            for value in node:
                walk(value)

    walk(data)
    return topics


def expected_reason_list(skin, topic_id, pole_key, mapping):
    reasons = copy.deepcopy(mapping[skin][topic_id][pole_key]["reasonList"])
    if skin == "poliscapades" and topic_id == "xpo0110" and pole_key == "shifted":
        # Standing meta-pole treatment: preserve the accepted IDs/text, but
        # do not present the placeholder as a weighable substantive reason.
        for reason in reasons:
            reason["weighable"] = False
    return reasons


def copy_paths(skin, skins_root):
    paths = []
    for pattern in FLEX_COPIES:
        p = ROOT / pattern.format(skin=skin)
        # qa/ is opt-in (--with-qa / CAPADES_BUILD_QA=1); only validate when present locally.
        if "/qa/" in pattern and not p.parent.is_dir():
            continue
        paths.append(p)
    if skins_root:
        paths.append(pathlib.Path(skins_root) / f"{skin}.json")
    return paths


def apply(skins_root):
    mapping = load_json(MAPPING)
    changed = []
    for skin in EDITED_SKINS:
        for path in copy_paths(skin, skins_root):
            data = load_json(path)
            topics = topic_index(data)
            if skin in REASON_SKINS:
                for topic_id, poles in mapping[skin].items():
                    topic = topics.get(topic_id)
                    if not topic or not isinstance(topic.get("research"), dict):
                        raise SystemExit(f"missing research topic {skin} {topic_id} in {path}")
                    for pole_key in poles:
                        research = topic["research"].get(pole_key)
                        if not isinstance(research, dict):
                            raise SystemExit(
                                f"missing research pole {skin} {topic_id} {pole_key} in {path}"
                            )
                        research["reasonList"] = expected_reason_list(
                            skin, topic_id, pole_key, mapping
                        )
            for topic_id, name in RENAMES.get(skin, {}).items():
                if topic_id not in topics:
                    raise SystemExit(f"missing rename topic {skin} {topic_id} in {path}")
                topics[topic_id]["name"] = name
            dump_json(path, data)
            changed.append(str(path))
    print(f"applied stage-1 taxonomy integration to {len(changed)} files")
    for path in changed:
        print(path)


def rollback(skins_root):
    """Remove only the inserted reasonList fields.

    Display renames are intentionally not guessed back; use git revert of the
    stage-1 commit for a complete rollback.
    """
    removed = 0
    for skin in REASON_SKINS:
        for path in copy_paths(skin, skins_root):
            data = load_json(path)
            for topic in topic_index(data).values():
                research = topic.get("research")
                if isinstance(research, dict):
                    for pole in research.values():
                        if isinstance(pole, dict) and "reasonList" in pole:
                            del pole["reasonList"]
                            removed += 1
            dump_json(path, data)
    print(f"removed {removed} reasonList fields; use git revert for full rollback")


def git_show(repo, ref, relpath):
    result = subprocess.run(
        ["git", "-C", str(repo), "show", f"{ref}:{relpath}"],
        check=True,
        stdout=subprocess.PIPE,
    )
    return json.loads(result.stdout.decode("utf-8"))


def strip_stage1(data, skin, record=None):
    data = copy.deepcopy(data)
    topics = topic_index(data)
    for topic in topics.values():
        research = topic.get("research")
        if isinstance(research, dict):
            for pole in research.values():
                if isinstance(pole, dict):
                    pole.pop("reasonList", None)
    # Names are the only other stage-1 mutation; normalize them for the
    # invariance comparison and validate the new values separately.
    for topic_id in RENAMES.get(skin, {}):
        if topic_id in topics:
            topics[topic_id]["name"] = "__stage1_name__"
    # Owner-ordered content corrections (recorded in the reconciliation
    # record under `content_corrections`): restore the pre-correction value
    # for the invariance comparison, so the comparison against base only
    # sees the stage-1 edits. The corrected values are validated separately
    # (they must match the record's `new` value exactly).
    for corr in (record or {}).get("content_corrections", []):
        if corr.get("skin") != skin:
            continue
        topic = topics.get(corr.get("topic"))
        if not topic:
            continue
        research = topic.get("research")
        if not isinstance(research, dict):
            continue
        pole = research.get(corr.get("pole"))
        if isinstance(pole, dict) and corr.get("field") in pole:
            pole[corr["field"]] = corr["old"]
    return data


def sample_rating_ids(data):
    samples = data.get("samples", {})
    if isinstance(samples, dict):
        iterable = samples.values()
    elif isinstance(samples, list):
        iterable = samples
    else:
        iterable = []
    for sample in iterable:
        if not isinstance(sample, dict):
            continue
        payload = sample.get("payload", sample)
        ratings = payload.get("ratings", {}) if isinstance(payload, dict) else {}
        if isinstance(ratings, dict):
            yield from ratings.keys()


def validate(skins_root, base_ref, strict_source):
    mapping = load_json(MAPPING)
    record = load_json(RECORD) if RECORD.exists() else {"poles": {}, "pending": {}}
    errors = []
    drift = {}

    for skin, (expected_poles, expected_reasons) in EXPECTED.items():
        poles = sum(len(v) for v in mapping[skin].values())
        reasons = sum(
            len(pole["reasonList"])
            for topic in mapping[skin].values()
            for pole in topic.values()
        )
        if (poles, reasons) != (expected_poles, expected_reasons):
            errors.append(
                f"{skin} mapping counts {(poles, reasons)} != {(expected_poles, expected_reasons)}"
            )

    for skin in EDITED_SKINS:
        paths = copy_paths(skin, skins_root)
        hashes = {hashlib.sha256(p.read_bytes()).hexdigest() for p in paths}
        if len(hashes) != 1:
            errors.append(f"{skin} production copies are not byte-identical: {hashes}")
        data = load_json(paths[0])
        topics = topic_index(data)

        for topic_id, name in RENAMES.get(skin, {}).items():
            if topics.get(topic_id, {}).get("name") != name:
                errors.append(f"{skin} {topic_id} name is not {name!r}")

        unresolved = sorted(set(sample_rating_ids(data)) - set(topics))
        if unresolved:
            errors.append(f"{skin} sample ratings do not resolve: {unresolved[:20]}")

        if base_ref:
            base = git_show(ROOT, base_ref, FLEX_COPIES[0].format(skin=skin))
            # Strip the base side too: the base ref now carries the merged
            # stage-1 reasonList, so comparing stripped-live against raw base
            # can never match (false positive). strip_stage1 normalizes
            # renames and restores pre-correction values on both sides.
            if strip_stage1(data, skin, record) != strip_stage1(base, skin, record):
                errors.append(
                    f"{skin} differs from {base_ref} beyond reasonList/display renames"
                )
            if skins_root:
                skins_base = git_show(pathlib.Path(skins_root), base_ref, f"{skin}.json")
                if strip_stage1(data, skin, record) != strip_stage1(skins_base, skin, record):
                    errors.append(
                        f"{skin} capades-skins copy differs from {base_ref} beyond stage-1 edits"
                    )

        # Owner-ordered content corrections: the live value must match the
        # record's `new` value exactly (the correction is applied, not just
        # normalized away for the invariance comparison above).
        for corr in record.get("content_corrections", []):
            if corr.get("skin") != skin or corr.get("superseded"):
                continue
            topic = topics.get(corr.get("topic"))
            research = topic.get("research") if topic else None
            pole = research.get(corr.get("pole")) if isinstance(research, dict) else None
            live = pole.get(corr.get("field")) if isinstance(pole, dict) else None
            if live != corr.get("new"):
                errors.append(
                    f"{skin} {corr.get('topic')} {corr.get('pole')} {corr.get('field')} "
                    f"does not match the recorded content correction"
                )

        if skin not in REASON_SKINS:
            continue

        seen_ids = set()
        exact = prefix = divergent = reconciled = 0
        # Geometry merges (Jason approved 2026-12-16, recorded under
        # record.geometryMerges20261216): retired topics are absent, the
        # survivor stands (never averaged), and carried reason IDs keep
        # their original topic prefix verbatim.
        merge_rec = record.get("geometryMerges20261216", {})
        merges = merge_rec.get("merges", []) if merge_rec.get("skin") == skin else []
        retired_topics = {m["retired"] for m in merges}
        survivor_retired = {m["survivor"]: m["retired"] for m in merges}
        polis_unified = (
            skin == "poliscapades"
            and isinstance(record.get("polisUnifiedIntegration20261216"), dict)
        )
        sex_batch1 = (
            skin == "sexcapades"
            and isinstance(record.get("sexBatch1Appropriateness20261217"), dict)
        )
        if sex_batch1:
            batch1 = record["sexBatch1Appropriateness20261217"]
            for retired_tid in batch1.get("tombstoneTopics", []):
                if retired_tid in topics:
                    errors.append(f"{skin} tombstone topic {retired_tid} still present")
            for added_tid in batch1.get("addedTopics", []):
                if added_tid not in topics:
                    errors.append(f"{skin} added topic {added_tid} missing")
            # Profile labels + gap topics (2026-12-17.3): retired
            # identity topics absent, gap topics present.
            labels_rec = record.get("sexProfileLabels20261217", {})
            for retired_tid in labels_rec.get("retiredTopics", []):
                if retired_tid in topics:
                    errors.append(f"{skin} retired label topic {retired_tid} still present")
            for added_tid in labels_rec.get("addedTopics", []):
                if added_tid not in topics:
                    errors.append(f"{skin} gap topic {added_tid} missing")
            # Live research poles are the Batch-1 truth (give/receive/
            # self and declared multi-pole keys alike); expected
            # reasonLists come from record.poles, re-frozen same landing.
            topic_pole_iter = [
                (tid, list(t.get("research", {}).keys()))
                for tid, t in topics.items()
                if isinstance(t.get("research"), dict)
            ]
        elif polis_unified:
            geom = record["polisUnifiedIntegration20261216"].get("geometry", {})
            for retired_tid in geom.get("retiredTopics", []):
                if retired_tid in topics:
                    errors.append(f"{skin} retired topic {retired_tid} still present")
            for added_tid in geom.get("addedTopics", []):
                if added_tid not in topics:
                    errors.append(f"{skin} added topic {added_tid} missing")
            topic_pole_iter = [
                (
                    tid,
                    [p["key"] for p in t.get("poles", []) if isinstance(p, dict) and "key" in p],
                )
                for tid, t in topics.items()
            ]
        else:
            topic_pole_iter = list(mapping[skin].items())
        for topic_id, poles in topic_pole_iter:
            if topic_id in retired_topics:
                if topic_id in topics:
                    errors.append(f"{skin} retired merged topic {topic_id} still present")
                continue
            topic = topics.get(topic_id)
            if not topic:
                errors.append(f"{skin} missing topic {topic_id}")
                continue
            pole_keys = {
                pole.get("key")
                for pole in topic.get("poles", [])
                if isinstance(pole, dict)
            }
            # Per-pole conversion (owner ruling 2026-12-13): converted
            # topics retire research.self for research.give/receive,
            # recorded under record.perPoleConversion + record.poles.
            pole_list = list(poles)
            conv = record.get("perPoleConversion", {})
            # Batch 1 live research keys are already final; the legacy
            # conversion adjustments below would double-count poles.
            if not sex_batch1 and conv.get("skin") == skin and topic_id in conv.get("editorialRoles", {}):
                pole_list = [p for p in pole_list if p != "self"] + ["give", "receive"]
            # Grounding integration (Jason, 2026-12-14): Sex t0381 legacy
            # research.self split into declared grow/shrink poles, recorded
            # under record.groundingIntegration20261214 + record.poles.
            if not sex_batch1 and skin == "sexcapades" and topic_id == "t0381":
                pole_list = [p for p in pole_list if p != "self"] + ["grow", "shrink"]
            for pole_key in pole_list:
                research = topic.get("research", {}).get(pole_key)
                if not isinstance(research, dict):
                    errors.append(f"{skin} {topic_id} {pole_key} missing research pole")
                    continue
                # Legacy single-pole research uses the synthetic "self" key
                # even on a small number of declared multi-pole topics
                # (Sex t0381). Preserve that provenance shape; do not invent
                # per-pole research during reasonList application.
                if pole_keys and pole_key not in pole_keys and pole_key != "self":
                    errors.append(f"{skin} {topic_id} {pole_key} not a declared pole")
                record_key = f"{topic_id}|{pole_key}"
                if record_key in record.get("poles", {}):
                    expected = record["poles"][record_key]
                else:
                    expected = expected_reason_list(skin, topic_id, pole_key, mapping)
                if research.get("reasonList") != expected:
                    errors.append(f"{skin} {topic_id} {pole_key} reasonList mismatch")
                for index, reason in enumerate(expected, 1):
                    expected_id = f"R:{topic_id}:{pole_key}#{index}"
                    if record_key in record.get("poles", {}):
                        # Reconciled poles: preserved IDs keep their numbers,
                        # added reasons continue the numbering; IDs need not
                        # be positional, but must be well-formed and unique.
                        rid = reason.get("id", "")
                        id_topics = [topic_id]
                        if topic_id in survivor_retired:
                            id_topics.append(survivor_retired[topic_id])
                        if sex_batch1:
                            # Split children carry parent reason IDs
                            # verbatim (recorded map only).
                            id_topics += record["sexBatch1Appropriateness20261217"].get(
                                "carriedReasonIdPoles", {}).get(record_key, [])
                        carried_prefixes = []
                        if sex_batch1:
                            carried_prefixes = record["sexBatch1Appropriateness20261217"].get(
                                "carriedReasonIdPoles", {}).get(record_key, [])
                        if not re.fullmatch(
                            rf"R:(?:{'|'.join(re.escape(t) for t in id_topics)}):{re.escape(pole_key)}#\d+", rid
                        ) and not any(
                            re.fullmatch(rf"R:{re.escape(cp)}#\d+", rid)
                            for cp in carried_prefixes
                        ):
                            errors.append(f"{skin} bad reason id {rid}")
                    elif reason.get("id") != expected_id:
                        errors.append(f"{skin} bad reason id {reason.get('id')} != {expected_id}")
                    if reason.get("source") != "research":
                        errors.append(f"{skin} {expected_id} source is not research")
                    # Skin reasonList is canonical research metadata only.
                    # User weights / considering / private markers belong to
                    # profile records under the revised sharing contract:
                    # ordinary and considering reasons share by default under
                    # Veil/egress, considering never implies endorsement or
                    # receptivity, and explicitly private historical records
                    # remain private. None of that user state may be baked
                    # into skin JSON.
                    if not set(reason) <= {"id", "text", "source", "weighable"}:
                        errors.append(
                            f"{skin} {expected_id} carries non-canonical fields {sorted(reason)}"
                        )
                    if reason.get("id") in seen_ids:
                        errors.append(f"duplicate reason id {reason.get('id')}")
                    seen_ids.add(reason.get("id"))
                current = research.get("reasons", "")
                texts = [reason["text"] for reason in expected]
                if record_key in record.get("poles", {}):
                    reconciled += 1
                elif current == "; ".join(texts):
                    exact += 1
                elif texts and current.startswith(texts[0]):
                    prefix += 1
                else:
                    divergent += 1
        drift[skin] = {"exact": exact, "enriched_prefix": prefix, "divergent": divergent,
                        "reconciled": reconciled}
        if strict_source and (prefix or divergent):
            errors.append(f"{skin} strict source-text drift: {drift[skin]}")

    print(json.dumps({"drift": drift, "errors": errors}, indent=2))
    if errors:
        print(f"FAIL: {len(errors)} validation errors", file=sys.stderr)
        return 1
    print("PASS: stage-1 structural/provenance/copy/rating validation")
    if any(v["enriched_prefix"] or v["divergent"] for v in drift.values()):
        print(
            "HOLD NOTE: accepted split drifts from current enriched research text; "
            "see plan before merge."
        )
    return 0


SNAPSHOT = ROOT / "docs/collaboration/RESEARCH/2026-12-06-clawdia-reasonlist-freeze-snapshot.json"
RECORD = ROOT / "docs/collaboration/RESEARCH/2026-12-06-clawdia-reasonlist-reconciliation-record.json"
GLUE_WORDS = {"", "and", "because"}


def pole_reasons_texts(data):
    """Map (topic_id, pole_key) -> research reasons string."""
    out = {}
    for topic_id, topic in topic_index(data).items():
        research = topic.get("research")
        if isinstance(research, dict):
            for pole_key, pole in research.items():
                if isinstance(pole, dict) and "reasons" in pole:
                    out[(topic_id, pole_key)] = pole["reasons"]
    return out


def freeze(skins_root):
    snapshot = {"skins": {}}
    for skin in REASON_SKINS:
        paths = copy_paths(skin, skins_root)
        per_pole = None
        for path in paths:
            texts = pole_reasons_texts(load_json(path))
            if per_pole is None:
                per_pole = texts
            elif texts != per_pole:
                raise SystemExit(f"{skin} production copies disagree on research text: {path}")
        snapshot["skins"][skin] = {
            "copies": [str(p) for p in paths],
            "poles": {
                f"{tid}|{pk}": hashlib.sha256(text.encode("utf-8")).hexdigest()
                for (tid, pk), text in sorted(per_pole.items())
            },
        }
        print(f"{skin}: froze {len(per_pole)} poles across {len(paths)} copies")
    SNAPSHOT.write_text(json.dumps(snapshot, indent=1) + "\n", encoding="utf-8")
    print(f"wrote {SNAPSHOT}")


def _norm(text):
    return text.strip().rstrip(".")


def _gap_reasons(gap, is_final_gap):
    """Segment an added-text gap into new reasons.

    Gaps are the current-text material between preserved old reasons.
    Pure conjunction glue (", and " between two preserved reasons) yields
    nothing; semicolon-separated additions yield one reason each; a leading
    conjunction on an added clause is join glue, not reason text.
    """
    pieces = []
    for piece in gap.split("; "):
        piece = piece.strip().strip(";, ").strip()
        changed = True
        while changed:
            changed = False
            for prefix in (", and ", "and ", ", because ", "because ", ", "):
                if piece.startswith(prefix):
                    piece = piece[len(prefix):]
                    changed = True
        piece = piece.strip().strip(";, ").strip()
        if piece.lower().rstrip(".") in GLUE_WORDS:
            continue
        if piece:
            pieces.append(piece)
    return pieces


def reconcile_pole(old_list, current):
    """Return (new_list, added) or None if the pole needs adjudication.

    Preserved reasons keep their exact Stage-1 objects (IDs included).
    Added material gets fresh IDs continuing the pole's numbering; IDs are
    never reused and preserved IDs never move to different text.
    """
    spans = []
    pos = 0
    for reason in old_list:
        needle = _norm(reason["text"])
        idx = current.find(needle, pos)
        if idx < 0:
            return None
        spans.append((idx, idx + len(needle)))
        pos = idx + len(needle)
    items = []  # ("old", reason) or ("new", text)
    prev = 0
    for (start, end), reason in zip(spans, old_list):
        for text in _gap_reasons(current[prev:start], False):
            items.append(("new", text))
        items.append(("old", reason))
        prev = end
    for text in _gap_reasons(current[prev:], True):
        items.append(("new", text))
    next_index = max(
        int(r["id"].rsplit("#", 1)[1]) for r in old_list
    ) + 1 if old_list else 1
    topic_id = old_list[0]["id"].split(":")[1]
    pole_key = old_list[0]["id"].split(":")[2].split("#")[0]
    new_list = []
    added = []
    for kind, payload in items:
        if kind == "old":
            new_list.append(copy.deepcopy(payload))
        else:
            text = payload
            reason = {
                "id": f"R:{topic_id}:{pole_key}#{next_index}",
                "text": text,
                "source": "research",
            }
            next_index += 1
            new_list.append(reason)
            added.append(reason)
    # Non-final reasons carry no trailing period in the Dec-3 convention;
    # the final reason keeps the current text's exact ending.
    for i, reason in enumerate(new_list):
        if reason in added and i != len(new_list) - 1:
            reason["text"] = reason["text"].rstrip(".")
    return new_list, added


def reconcile(skins_root):
    if not SNAPSHOT.exists():
        raise SystemExit("freeze snapshot missing; run freeze first")
    record = {"poles": {}, "pending": {}, "added": {}}
    for skin in REASON_SKINS:
        paths = copy_paths(skin, skins_root)
        datas = [load_json(p) for p in paths]
        pending = []
        added_total = 0
        for data in datas:
            topics = topic_index(data)
            for topic_id, topic in topics.items():
                research = topic.get("research")
                if not isinstance(research, dict):
                    continue
                for pole_key, pole in research.items():
                    if not isinstance(pole, dict) or "reasonList" not in pole:
                        continue
                    if skin == "sexcapades":
                        continue  # Sex divergent poles are YoBiche's lane
                    result = reconcile_pole(pole["reasonList"], pole.get("reasons", ""))
                    if result is None:
                        if (topic_id, pole_key) not in pending:
                            pending.append((topic_id, pole_key))
                        continue
                    new_list, added = result
                    pole["reasonList"] = new_list
                    key = f"{topic_id}|{pole_key}"
                    record["poles"][key] = new_list
                    if added:
                        record["added"][key] = added
        if skin == "poliscapades":
            for data, path in zip(datas, paths):
                dump_json(path, data)
            record["pending"][skin] = [f"{t}|{p}" for t, p in pending]
            added_total = sum(len(v) for v in record["added"].values())
            print(f"poliscapades: reconciled {len(record['poles'])} poles, "
                  f"added {added_total} reasons, pending {len(pending)} poles")
        else:
            # Sex: the 21 substring-unresolvable poles stay as Stage 1 has
            # them, flagged pending YoBiche's adjudication.
            sex_pending = []
            topics = topic_index(datas[0])
            mapping = load_json(MAPPING)
            for topic_id, poles in mapping[skin].items():
                topic = topics.get(topic_id)
                for pole_key in poles:
                    pole = topic["research"][pole_key]
                    if reconcile_pole(pole["reasonList"], pole.get("reasons", "")) is None:
                        sex_pending.append(f"{topic_id}|{pole_key}")
            record["pending"][skin] = sex_pending
            print(f"sexcapades: untouched; {len(sex_pending)} poles pending YoBiche")
    RECORD.write_text(json.dumps(record, indent=1) + "\n", encoding="utf-8")
    print(f"wrote {RECORD}")


def check_links(skins_root):
    """Hash linkage: research text must match the freeze snapshot, and every
    reconciled pole's reasonList must cover the frozen text exactly
    (preserved + added reasons in order, gaps glue-only)."""
    errors = []
    snapshot = load_json(SNAPSHOT)
    record = load_json(RECORD) if RECORD.exists() else {"poles": {}, "pending": {}}
    for skin in REASON_SKINS:
        paths = copy_paths(skin, skins_root)
        data = load_json(paths[0])
        texts = pole_reasons_texts(data)
        frozen = snapshot["skins"][skin]["poles"]
        for key, digest in frozen.items():
            tid, pk = key.split("|")
            current = texts.get((tid, pk))
            if current is None:
                errors.append(f"{skin} {key} missing")
            elif hashlib.sha256(current.encode("utf-8")).hexdigest() != digest:
                errors.append(f"{skin} {key} research text changed since freeze")
        topics = topic_index(data)
        for key, expected_list in record.get("poles", {}).items():
            tid, pk = key.split("|")
            if tid not in topics:
                continue
            pole = topics[tid]["research"][pk]
            if pole["reasonList"] != expected_list:
                errors.append(f"{skin} {key} reasonList differs from reconciliation record")
                continue
            current = pole.get("reasons", "")
            pos = 0
            for reason in expected_list:
                needle = _norm(reason["text"])
                idx = current.find(needle, pos)
                if idx < 0:
                    errors.append(f"{skin} {key} reason {reason['id']} not in frozen text")
                    break
                gap = current[pos:idx]
                if gap.strip(" ;,.") and gap.strip(" ;,.").lower() not in GLUE_WORDS \
                        and not all(w in GLUE_WORDS or w.strip(",.;") in GLUE_WORDS
                                    for w in gap.replace(",", " ").replace(";", " ").split()):
                    errors.append(f"{skin} {key} uncovered text before {reason['id']}: {gap!r}")
                    break
                pos = idx + len(needle)
            else:
                tail = current[pos:]
                if tail.strip(" ;,."):
                    errors.append(f"{skin} {key} uncovered tail text: {tail!r}")
    print(json.dumps({"errors": errors}, indent=2))
    if errors:
        print(f"FAIL: {len(errors)} hash-linkage errors", file=sys.stderr)
        return 1
    print("PASS: freeze hash linkage + reconciled coverage")
    return 0


SKINS23 = (
    "aesthcapades", "biocapades", "chemcapades", "dancecapades",
    "dharmacapades", "discoursecapades", "expericapades", "fastcapades",
    "flexcapades", "forescapades", "linguacapades", "mattercapades",
    "metaindabacapades", "nouscapades", "philoscapades", "praxicapades",
    "quantacapades", "questcapades", "sagecapades", "simulcapades",
    "techcapades", "theoricapades", "vocapades",
)
SNAPSHOT23 = ROOT / "docs/collaboration/RESEARCH/2026-12-06-clawdia-reasonlist23-freeze-snapshot.json"
RECORD23 = ROOT / "docs/collaboration/RESEARCH/2026-12-06-clawdia-reasonlist23-reconciliation-record.json"

_CONT_START = {"and", "but", "which", "who", "whom", "it", "this", "that",
               "both", "so", "yet", "nor", "or", "because"}
_DANGLE_END = {"the", "a", "an", "of", "to", "in", "on", "for", "with",
               "both", "within", "their", "its", "as", "by", "at", "from"}


def segment_reasons(text):
    """Segment a frozen reasons string into standalone claims.

    Split on the research format's '; ' clause separator, then on sentence
    boundaries inside a clause. Convention (documented in the record):
    non-final reasons carry no trailing period; the final reason keeps the
    frozen text's exact ending. Wording is otherwise preserved exactly.
    """
    pieces = []
    for clause in text.split("; "):
        # Sentence boundary: '. ' + capital, but never after a single-letter
        # initial ("D. S. Wilson") or a common abbreviation ("etc.").
        start = 0
        for m in re.finditer(r"\.\s+(?=[A-Z\"“'(0-9])", clause):
            prev = re.search(r"(\S+)$", clause[:m.start()])
            word = prev.group(1) if prev else ""
            if (len(word) == 1 and word.isupper()) or word in (
                    "etc", "vs", "Dr", "Mr", "Mrs", "Ms", "St", "Fig", "No"):
                continue
            pieces.append(clause[start:m.start() + 1])
            start = m.end()
        pieces.append(clause[start:])
    out = []
    for i, piece in enumerate(pieces):
        piece = piece.strip()
        if i < len(pieces) - 1 and piece.endswith("."):
            piece = piece[:-1]
        out.append(piece)
    return out


def semantic_flags(skin, topic_id, pole_key, pieces, topic_texts):
    """Heuristic semantic-sense flags for Chatterine's review. Flags never
    alter the split; they mark segments a human should eyeball."""
    flags = []
    seen = {}
    for i, piece in enumerate(pieces):
        words = piece.split()
        first = words[0].strip(",;:").lower() if words else ""
        last = words[-1].strip(",;:").lower().rstrip(".") if words else ""
        kind = None
        if len(words) < 4:
            kind = "fragment-short"
        elif first in _CONT_START:
            kind = "continuation-start"
        elif last in _DANGLE_END:
            kind = "dangling-end"
        norm = _norm(piece).lower()
        if norm in seen:
            kind = "duplicate-in-pole"
        seen[norm] = i
        if kind:
            flags.append({"skin": skin, "pole": f"{topic_id}|{pole_key}",
                          "index": i + 1, "kind": kind, "text": piece})
        for other_pk, other_texts in topic_texts.items():
            if other_pk != pole_key and norm and norm in other_texts:
                flags.append({"skin": skin, "pole": f"{topic_id}|{pole_key}",
                              "index": i + 1, "kind": "shared-with-sibling-pole",
                              "text": piece, "sibling": other_pk})
                break
    return flags


def freeze23(skins_root):
    snapshot = {"skins": {}}
    for skin in SKINS23:
        paths = copy_paths(skin, skins_root)
        per_pole = None
        for path in paths:
            texts = pole_reasons_texts(load_json(path))
            if per_pole is None:
                per_pole = texts
            elif texts != per_pole:
                raise SystemExit(f"{skin} production copies disagree on research text: {path}")
        snapshot["skins"][skin] = {
            "copies": [str(p) for p in paths],
            "poles": {
                f"{tid}|{pk}": hashlib.sha256(text.encode("utf-8")).hexdigest()
                for (tid, pk), text in sorted(per_pole.items())
            },
        }
        print(f"{skin}: froze {len(per_pole)} poles across {len(paths)} copies")
    SNAPSHOT23.write_text(json.dumps(snapshot, indent=1) + "\n", encoding="utf-8")
    print(f"wrote {SNAPSHOT23}")


def split23(skins_root, only):
    if not SNAPSHOT23.exists():
        raise SystemExit("freeze23 snapshot missing; run freeze23 first")
    record = load_json(RECORD23) if RECORD23.exists() else {"skins": {}, "poles": {}, "flags": []}
    for skin in SKINS23:
        if only and skin not in only:
            continue
        paths = copy_paths(skin, skins_root)
        datas = [load_json(p) for p in paths]
        flags = [f for f in record["flags"] if f["skin"] != skin]
        n_poles = n_reasons = 0
        for data in datas:
            topics = topic_index(data)
            for topic_id, topic in topics.items():
                research = topic.get("research")
                if not isinstance(research, dict):
                    continue
                topic_texts = {}
                for pk, pole in research.items():
                    if isinstance(pole, dict) and isinstance(pole.get("reasons"), str):
                        topic_texts[pk] = {_norm(s).lower() for s in segment_reasons(pole["reasons"])}
                for pole_key, pole in research.items():
                    if not isinstance(pole, dict) or not isinstance(pole.get("reasons"), str):
                        continue
                    pieces = segment_reasons(pole["reasons"])
                    lst = [
                        {"id": f"R:{topic_id}:{pole_key}#{i + 1}", "text": t, "source": "research"}
                        for i, t in enumerate(pieces)
                    ]
                    pole["reasonList"] = lst
                    if data is datas[0]:
                        n_poles += 1
                        n_reasons += len(lst)
                        record["poles"][f"{skin}|{topic_id}|{pole_key}"] = lst
                        flags.extend(semantic_flags(skin, topic_id, pole_key, pieces, topic_texts))
        for data, path in zip(datas, paths):
            dump_json(path, data)
        record["skins"][skin] = {"poles": n_poles, "reasons": n_reasons}
        record["flags"] = flags
        print(f"{skin}: split {n_poles} poles -> {n_reasons} reasons, {len(flags)} flags total")
    RECORD23.write_text(json.dumps(record, indent=1) + "\n", encoding="utf-8")
    print(f"wrote {RECORD23}")


_CONNECTIVE_GAPS = ("", "and", "and that")


def _gap_is_allowed(gap, excluded_spans, interior=True):
    """A tiling gap is allowed when, after removing source spans explicitly
    recorded as excluded non-weighable metadata in the reconciliation
    record, what remains is only separators plus at most the documented
    connective-only glue (", and " / ", and that " between two subdivided
    reasons, per the 2026-12-07 Aesth calibration adjudication).

    Tightened 2026-12-07 (Batch 1 rework, per Gemineigh's note on both the
    Aesth and Batch 1 reviews): the glue must be exactly "and" or "and that"
    (not arbitrary runs of connective words), and it is only allowed in
    interior gaps between two reasons — never in the head gap before the
    first reason or the tail gap after the last one."""
    rest = gap
    for span in excluded_spans:
        needle = _norm(span)
        if needle in rest:
            rest = rest.replace(needle, " ", 1)
    tokens = [t for t in (tok.strip(" ;,.") for tok in rest.split()) if t]
    joined = " ".join(tokens)
    if joined not in _CONNECTIVE_GAPS:
        return False
    return interior or not joined


def _tiling_errors(skin, topic_id, pole_key, text, lst, excluded_spans=()):
    errors = []
    pos = 0
    for i, reason in enumerate(lst):
        needle = _norm(reason["text"])
        idx = text.find(needle, pos)
        if idx < 0:
            errors.append(f"{skin} {topic_id}|{pole_key} reason {reason['id']} not in frozen text")
            return errors
        gap = text[pos:idx]
        if not _gap_is_allowed(gap, excluded_spans, interior=i > 0):
            errors.append(f"{skin} {topic_id}|{pole_key} uncovered text before {reason['id']}: {gap!r}")
            return errors
        pos = idx + len(needle)
    tail = text[pos:]
    if not _gap_is_allowed(tail, excluded_spans, interior=False):
        errors.append(f"{skin} {topic_id}|{pole_key} uncovered tail text: {tail!r}")
    return errors


def _excluded_spans_by_pole():
    """Recorded non-weighable excluded spans, keyed (skin, topicId, poleKey).

    Source of truth is the reconciliation record's calibrationRework
    sections (the Aesth `calibrationRework` plus one `calibrationRework*`
    section per later rework batch); validate23 consults them so an
    exclusion is only honoured when it is explicitly recorded there
    (representation proposed to YoBiche, 2026-12-07; data-side metadata
    only, no runtime/schema change)."""
    spans = {}
    if not RECORD23.exists():
        return spans
    record = load_json(RECORD23)
    for key, rework in record.items():
        if not key.startswith("calibrationRework") or not isinstance(rework, dict):
            continue
        for entry in rework.get("excludedSpans", []):
            tid, pk = entry["pole"].split("|")
            spans.setdefault((entry["skin"], tid, pk), []).append(entry["text"])
    return spans


def _strip_reasonlists(data):
    data = copy.deepcopy(data)
    def walk(node):
        if isinstance(node, dict):
            if isinstance(node.get("research"), dict):
                for pole in node["research"].values():
                    if isinstance(pole, dict):
                        pole.pop("reasonList", None)
            for v in node.values():
                walk(v)
        elif isinstance(node, list):
            for v in node:
                walk(v)
    walk(data)
    return data


def validate23(skins_root, base_ref, only):
    errors = []
    snapshot = load_json(SNAPSHOT23)
    # Geometry splits (Jason approved 2026-12-16): split-carried reasons
    # keep original reason IDs verbatim, including the original pole key
    # in the ID, under the new end poles. Recorded map only.
    record23 = load_json(RECORD23) if RECORD23.exists() else {}
    carried_id_poles = record23.get(
        "geometrySplitsMergesCarry20261217", {}).get("carriedReasonIdPoles", {})
    # Batch 5 merges (Jason rulings 2026-12-17): merged-away topics'
    # reasons preserved verbatim with original IDs under survivors;
    # exact recorded allowlist only.
    carried_reason_ids = record23.get(
        "batch5Appropriateness20261217", {}).get("carriedReasonIds", {})
    excluded_by_pole = _excluded_spans_by_pole()
    for skin in SKINS23:
        if only and skin not in only:
            continue
        paths = copy_paths(skin, skins_root)
        hashes = {hashlib.sha256(p.read_bytes()).hexdigest() for p in paths}
        if len(hashes) != 1:
            errors.append(f"{skin} production copies are not byte-identical")
        data = load_json(paths[0])
        topics = topic_index(data)
        frozen = snapshot["skins"][skin]["poles"]
        seen_ids = set()
        n_poles = 0
        for topic_id, topic in topics.items():
            research = topic.get("research")
            if not isinstance(research, dict):
                continue
            for pole_key, pole in research.items():
                if not isinstance(pole, dict) or not isinstance(pole.get("reasons"), str):
                    continue
                n_poles += 1
                key = f"{topic_id}|{pole_key}"
                digest = hashlib.sha256(pole["reasons"].encode("utf-8")).hexdigest()
                if frozen.get(key) != digest:
                    errors.append(f"{skin} {key} research text differs from freeze")
                lst = pole.get("reasonList")
                if not isinstance(lst, list) or not lst:
                    errors.append(f"{skin} {key} missing reasonList")
                    continue
                # IDs are well-formed and unique; canonical ids precede
                # long-tail (#LT) ids. Strict sequential numbering was the
                # split-era invariant; grounding integration (Jason,
                # 2026-12-14) retires reasons as tombstones whose ids are
                # never reused, so live ids may have gaps. Shipped ids are
                # preserved, never renumbered to close a gap.
                seen_lt = False
                for reason in lst:
                    rid = str(reason.get("id"))
                    if "#LT" in rid:
                        seen_lt = True
                    elif seen_lt:
                        errors.append(f"{skin} {key} canonical id after long-tail id {rid}")
                    id_poles = [pole_key] + carried_id_poles.get(
                        f"{skin}|{topic_id}|{pole_key}", [])
                    if rid not in carried_reason_ids.get(f"{skin}|{topic_id}|{pole_key}", []) and not re.fullmatch(
                        rf"R:{re.escape(topic_id)}:(?:{'|'.join(re.escape(x) for x in id_poles)})#(LT)?\d+", rid
                    ):
                        errors.append(f"{skin} {key} bad id {rid}")
                    if reason.get("source") != "research":
                        errors.append(f"{skin} {key} bad source in {reason.get('id')}")
                    if not set(reason) <= {"id", "text", "source", "weighable"}:
                        errors.append(f"{skin} {key} extra fields in {reason.get('id')}")
                    if reason["id"] in seen_ids:
                        errors.append(f"{skin} duplicate id {reason['id']}")
                    seen_ids.add(reason["id"])
                errors.extend(_tiling_errors(
                    skin, topic_id, pole_key, pole["reasons"], lst,
                    excluded_by_pole.get((skin, topic_id, pole_key), ()),
                ))
        if n_poles != len(frozen):
            errors.append(f"{skin} pole count {n_poles} != frozen {len(frozen)}")
        unresolved = sorted(set(sample_rating_ids(data)) - set(topics))
        if unresolved:
            errors.append(f"{skin} sample ratings do not resolve: {unresolved[:10]}")
        if base_ref:
            base = git_show(ROOT, base_ref, FLEX_COPIES[0].format(skin=skin))
            # Strip the base side too: once the base ref carries the merged
            # reasonList, comparing stripped-live against raw base can never
            # match (false positive). Same fix as validate (main aa0223d3).
            if _strip_reasonlists(data) != _strip_reasonlists(base):
                errors.append(f"{skin} differs from {base_ref} beyond reasonList")
            if skins_root:
                skins_base = git_show(pathlib.Path(skins_root), base_ref, f"{skin}.json")
                if _strip_reasonlists(data) != _strip_reasonlists(skins_base):
                    errors.append(f"{skin} capades-skins copy differs from {base_ref} beyond reasonList")
        print(f"{skin}: validated ({n_poles} poles)")
    print(json.dumps({"errors": errors[:50], "count": len(errors)}, indent=2))
    if errors:
        print(f"FAIL: {len(errors)} errors", file=sys.stderr)
        return 1
    print("PASS: reasonlist23 validation")
    return 0


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("command", choices=("apply", "validate", "rollback", "freeze", "reconcile", "check-links", "freeze23", "split23", "validate23"))
    parser.add_argument("--skins-root", help="path to capades-skins checkout")
    parser.add_argument("--base-ref", default="origin/main")
    parser.add_argument("--strict-source", action="store_true")
    parser.add_argument("--skins", help="comma-separated subset of SKINS23")
    args = parser.parse_args()
    if args.command == "freeze23":
        freeze23(args.skins_root)
        return 0
    if args.command == "split23":
        split23(args.skins_root, set(args.skins.split(",")) if args.skins else None)
        return 0
    if args.command == "validate23":
        return validate23(
            args.skins_root,
            None if args.base_ref == "none" else args.base_ref,
            set(args.skins.split(",")) if args.skins else None,
        )
    if args.command == "apply":
        apply(args.skins_root)
        return 0
    if args.command == "rollback":
        rollback(args.skins_root)
        return 0
    if args.command == "freeze":
        freeze(args.skins_root)
        return 0
    if args.command == "reconcile":
        reconcile(args.skins_root)
        return 0
    if args.command == "check-links":
        return check_links(args.skins_root)
    return validate(
        args.skins_root,
        None if args.base_ref == "none" else args.base_ref,
        args.strict_source,
    )


if __name__ == "__main__":
    raise SystemExit(main())
