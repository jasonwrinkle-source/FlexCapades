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
            base_topics = topic_index(base)
            for topic_id in RENAMES.get(skin, {}):
                if topic_id in base_topics:
                    base_topics[topic_id]["name"] = "__stage1_name__"
            if strip_stage1(data, skin, record) != base:
                errors.append(
                    f"{skin} differs from {base_ref} beyond reasonList/display renames"
                )
            if skins_root:
                skins_base = git_show(pathlib.Path(skins_root), base_ref, f"{skin}.json")
                skins_topics = topic_index(skins_base)
                for topic_id in RENAMES.get(skin, {}):
                    if topic_id in skins_topics:
                        skins_topics[topic_id]["name"] = "__stage1_name__"
                if strip_stage1(data, skin, record) != skins_base:
                    errors.append(
                        f"{skin} capades-skins copy differs from {base_ref} beyond stage-1 edits"
                    )

        # Owner-ordered content corrections: the live value must match the
        # record's `new` value exactly (the correction is applied, not just
        # normalized away for the invariance comparison above).
        for corr in record.get("content_corrections", []):
            if corr.get("skin") != skin:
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
                        if not re.fullmatch(
                            rf"R:{re.escape(topic_id)}:{re.escape(pole_key)}#\d+", rid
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


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("command", choices=("apply", "validate", "rollback", "freeze", "reconcile", "check-links"))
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
