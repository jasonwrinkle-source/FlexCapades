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
        "xno0002": "Cognitive light cone: reach of concern",
        "xno0046": "Cognitive light cone: continuity and threshold",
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
    paths = [ROOT / pattern.format(skin=skin) for pattern in FLEX_COPIES]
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


def strip_stage1(data, skin):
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
            base_topics = topic_index(base)
            for topic_id in RENAMES.get(skin, {}):
                if topic_id in base_topics:
                    base_topics[topic_id]["name"] = "__stage1_name__"
            if strip_stage1(data, skin) != base:
                errors.append(
                    f"{skin} differs from {base_ref} beyond reasonList/display renames"
                )
            if skins_root:
                skins_base = git_show(pathlib.Path(skins_root), base_ref, f"{skin}.json")
                skins_topics = topic_index(skins_base)
                for topic_id in RENAMES.get(skin, {}):
                    if topic_id in skins_topics:
                        skins_topics[topic_id]["name"] = "__stage1_name__"
                if strip_stage1(data, skin) != skins_base:
                    errors.append(
                        f"{skin} capades-skins copy differs from {base_ref} beyond stage-1 edits"
                    )

        if skin not in REASON_SKINS:
            continue

        seen_ids = set()
        exact = prefix = divergent = 0
        for topic_id, poles in mapping[skin].items():
            topic = topics.get(topic_id)
            if not topic:
                errors.append(f"{skin} missing topic {topic_id}")
                continue
            pole_keys = {
                pole.get("key")
                for pole in topic.get("poles", [])
                if isinstance(pole, dict)
            }
            for pole_key in poles:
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
                expected = expected_reason_list(skin, topic_id, pole_key, mapping)
                if research.get("reasonList") != expected:
                    errors.append(f"{skin} {topic_id} {pole_key} reasonList mismatch")
                for index, reason in enumerate(expected, 1):
                    expected_id = f"R:{topic_id}:{pole_key}#{index}"
                    if reason.get("id") != expected_id:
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
                    if expected_id in seen_ids:
                        errors.append(f"duplicate reason id {expected_id}")
                    seen_ids.add(expected_id)
                current = research.get("reasons", "")
                texts = [reason["text"] for reason in expected]
                if current == "; ".join(texts):
                    exact += 1
                elif texts and current.startswith(texts[0]):
                    prefix += 1
                else:
                    divergent += 1
        drift[skin] = {"exact": exact, "enriched_prefix": prefix, "divergent": divergent}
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


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("command", choices=("apply", "validate", "rollback"))
    parser.add_argument("--skins-root", help="path to capades-skins checkout")
    parser.add_argument("--base-ref", default="origin/main")
    parser.add_argument("--strict-source", action="store_true")
    args = parser.parse_args()
    if args.command == "apply":
        apply(args.skins_root)
        return 0
    if args.command == "rollback":
        rollback(args.skins_root)
        return 0
    return validate(args.skins_root, args.base_ref, args.strict_source)


if __name__ == "__main__":
    raise SystemExit(main())
