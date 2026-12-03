#!/usr/bin/env python3
"""Deterministic validator and staleness checker for docs/collaboration/DATA/sage-capabilities.json.

Implements the owner-ruled 2/4/6-month staleness ladder (fresh <2m, stale 2-4m,
demoted 4-6m, dropped >=6m), locked S1 sageSampleId references, locked S6 domain
vocabulary, S2 per-fact sourcing, and the unknown != 0 cost invariant.

Usage:
  python3 scripts/check_sage_staleness.py
  python3 scripts/check_sage_staleness.py --as-of 2027-02-02
  python3 scripts/check_sage_staleness.py --format markdown
  python3 scripts/check_sage_staleness.py --self-test
"""

from __future__ import annotations

import argparse
import calendar
import datetime as dt
import json
import pathlib
import sys
from typing import Any

REPO_ROOT = pathlib.Path(__file__).resolve().parent.parent
DEFAULT_REGISTRY = REPO_ROOT / "docs" / "collaboration" / "DATA" / "sage-capabilities.json"
DEFAULT_SKIN = REPO_ROOT / "app" / "data" / "skins" / "sagecapades.json"

LOCKED_SAMPLE_IDS = {
    "sage-chatgpt",
    "sage-gemini",
    "sage-grok",
    "sage-Muse",
    "sage-deepseek",
    "sage-llama",
    "sage-mistral",
    "sage-qwen",
}

LOCKED_DOMAIN_IDS = {
    "xsa0001",
    "xsa0002",
    "xsa0003",
    "xsa0004",
    "xsa0005",
    "xsa0006",
    "xsa0007",
    "xsa0042",
    "xsa0043",
    "xsa0044",
    "xsa0047",
    "xsa0048",
}

ALLOWED_TIERS = {"Free", "Paid subscription", "API-only", "unknown"}
ALLOWED_AVAILABILITY = {"GA", "Preview", "Waitlist", "Deprecated"}
ALLOWED_COST_STATUS = {"verified", "unknown"}
NO_EVIDENCE_CLAIM = "No reliable evidence found"


def parse_iso_date(value: str) -> dt.date:
    return dt.date.fromisoformat(value)


def add_calendar_months(start: dt.date, months: int) -> dt.date:
    """Add exact calendar months, clamping to the target month's last valid day."""
    total_months = (start.year * 12 + (start.month - 1)) + months
    year, zero_month = divmod(total_months, 12)
    month = zero_month + 1
    last_day = calendar.monthrange(year, month)[1]
    return dt.date(year, month, min(start.day, last_day))


def classify_staleness(last_verified: dt.date, as_of: dt.date) -> str:
    """Owner-ruled 2026-12-02 ladder: <2m fresh, 2-4m stale, 4-6m demoted, >=6m dropped."""
    if as_of >= add_calendar_months(last_verified, 6):
        return "dropped"
    if as_of >= add_calendar_months(last_verified, 4):
        return "demoted"
    if as_of >= add_calendar_months(last_verified, 2):
        return "stale"
    return "fresh"


def load_skin_sets(skin_path: pathlib.Path) -> tuple[set[str], set[str]]:
    skin = json.loads(skin_path.read_text(encoding="utf-8"))
    model_samples = {
        k for k, v in skin.get("samples", {}).items() if isinstance(v, dict) and v.get("kind") == "sample"
    }
    job_topics: set[str] = set()
    for cat in skin.get("categories", []):
        for sc in cat.get("subcategories", []):
            if sc.get("id") in {"sub-writing-thinking", "sub-everyday-use"}:
                for topic in sc.get("topics", []):
                    job_topics.add(topic["id"])
    return model_samples, job_topics


def validate_registry(data: dict[str, Any], skin_path: pathlib.Path | None = None) -> list[str]:
    errors: list[str] = []

    if data.get("schemaVersion") != "1.1.0":
        errors.append(f"Expected top-level schemaVersion '1.1.0', got {data.get('schemaVersion')!r}")
    if data.get("sourceStandard") != "vendor-self-description":
        errors.append("Top-level sourceStandard must be 'vendor-self-description'")

    valid_samples = set(LOCKED_SAMPLE_IDS)
    valid_domains = set(LOCKED_DOMAIN_IDS)
    if skin_path is not None and skin_path.exists():
        skin_samples, skin_domains = load_skin_sets(skin_path)
        if skin_samples != LOCKED_SAMPLE_IDS:
            errors.append(f"Skin model samples drifted from locked S1 set: {sorted(skin_samples)}")
        if skin_domains != LOCKED_DOMAIN_IDS:
            errors.append(f"Skin job topics drifted from locked S6 set: {sorted(skin_domains)}")
        valid_samples = skin_samples
        valid_domains = skin_domains

    records = data.get("records")
    if not isinstance(records, list) or not records:
        errors.append("Registry must contain a non-empty 'records' list")
        return errors

    seen_samples: set[str] = set()
    for idx, rec in enumerate(records):
        prefix = f"records[{idx}] ({rec.get('modelId', 'unknown')})"

        sample_id = rec.get("sageSampleId")
        if sample_id not in valid_samples:
            errors.append(f"{prefix}: invalid S1 sageSampleId {sample_id!r}")
        else:
            seen_samples.add(sample_id)

        for req_key in ("modelId", "provider", "versionTag", "lastVerifiedDate", "lineageGroup"):
            if not isinstance(rec.get(req_key), str) or not rec[req_key].strip():
                errors.append(f"{prefix}: missing required non-empty string '{req_key}'")

        try:
            parse_iso_date(rec["lastVerifiedDate"])
        except Exception:
            errors.append(f"{prefix}: invalid ISO lastVerifiedDate {rec.get('lastVerifiedDate')!r}")

        if rec.get("releaseDate") is not None:
            try:
                parse_iso_date(rec["releaseDate"])
            except Exception:
                errors.append(f"{prefix}: invalid ISO releaseDate {rec.get('releaseDate')!r}")

        if rec.get("lastReviewedBy") not in {"YoBiche", "Clawdia", "pending"}:
            errors.append(f"{prefix}: invalid S5 lastReviewedBy {rec.get('lastReviewedBy')!r}")
        if rec.get("lastReviewedBy") == "pending" and rec.get("lastReviewedDate") is not None:
            errors.append(f"{prefix}: lastReviewedDate must be null while lastReviewedBy is 'pending'")
        if rec.get("lastReviewedBy") in {"YoBiche", "Clawdia"}:
            try:
                parse_iso_date(rec["lastReviewedDate"])
            except Exception:
                errors.append(f"{prefix}: reviewed record must carry valid ISO lastReviewedDate")

        af = rec.get("accessFacts")
        if not isinstance(af, dict):
            errors.append(f"{prefix}: missing accessFacts block")
        else:
            if af.get("availability") not in ALLOWED_AVAILABILITY:
                errors.append(f"{prefix}: invalid accessFacts.availability {af.get('availability')!r}")
            if af.get("contextWindowTokens") is not None:
                if not isinstance(af["contextWindowTokens"], int) or af["contextWindowTokens"] <= 0:
                    errors.append(f"{prefix}: contextWindowTokens must be positive int or null")
                if not (isinstance(af.get("sourceUrl"), str) and af["sourceUrl"].startswith("https://")):
                    errors.append(f"{prefix}: S2 violation — numeric contextWindowTokens requires https sourceUrl")
                try:
                    parse_iso_date(af.get("sourceDate", ""))
                except Exception:
                    errors.append(f"{prefix}: S2 violation — numeric contextWindowTokens requires ISO sourceDate")

        cf = rec.get("costFacts")
        if not isinstance(cf, dict):
            errors.append(f"{prefix}: missing costFacts block")
        else:
            status = cf.get("costStatus")
            if status not in ALLOWED_COST_STATUS:
                errors.append(f"{prefix}: invalid costFacts.costStatus {status!r}")
            if cf.get("subscriptionTierRequired") not in ALLOWED_TIERS:
                errors.append(f"{prefix}: S3 violation — invalid subscriptionTierRequired {cf.get('subscriptionTierRequired')!r}")
            in_p = cf.get("inputPer1MTokens")
            out_p = cf.get("outputPer1MTokens")
            if status == "unknown":
                if in_p is not None or out_p is not None:
                    errors.append(f"{prefix}: unknown != 0 violation — costStatus='unknown' must have null prices")
            elif status == "verified":
                if in_p is None or out_p is None:
                    errors.append(f"{prefix}: costStatus='verified' requires non-null input/output prices")
                elif not isinstance(in_p, (int, float)) or not isinstance(out_p, (int, float)) or in_p < 0 or out_p < 0:
                    errors.append(f"{prefix}: prices must be non-negative numbers")
                if not (isinstance(cf.get("sourceUrl"), str) and cf["sourceUrl"].startswith("https://")):
                    errors.append(f"{prefix}: S2 violation — verified costFacts requires https sourceUrl")
                try:
                    parse_iso_date(cf.get("sourceDate", ""))
                except Exception:
                    errors.append(f"{prefix}: S2 violation — verified costFacts requires ISO sourceDate")

        ev_list = rec.get("capabilityEvidence")
        if not isinstance(ev_list, list) or not ev_list:
            errors.append(f"{prefix}: capabilityEvidence must be a non-empty list")
        else:
            for eidx, ev in enumerate(ev_list):
                eprefix = f"{prefix}.capabilityEvidence[{eidx}]"
                if ev.get("domain") not in valid_domains:
                    errors.append(f"{eprefix}: S6 violation — domain {ev.get('domain')!r} not in locked 12 job topics")
                claim = ev.get("claim")
                if not isinstance(claim, str) or not claim.strip():
                    errors.append(f"{eprefix}: missing claim")
                elif claim == NO_EVIDENCE_CLAIM:
                    if ev.get("sourceUrl") is not None or ev.get("sourceDate") is not None:
                        errors.append(f"{eprefix}: '{NO_EVIDENCE_CLAIM}' must have null sourceUrl and sourceDate")
                else:
                    if not (isinstance(ev.get("sourceUrl"), str) and ev["sourceUrl"].startswith("https://")):
                        errors.append(f"{eprefix}: sourced claim requires https sourceUrl")
                    try:
                        parse_iso_date(ev.get("sourceDate", ""))
                    except Exception:
                        errors.append(f"{eprefix}: sourced claim requires valid ISO sourceDate")

    missing_samples = valid_samples - seen_samples
    if missing_samples:
        errors.append(f"Registry missing locked S1 sageSampleIds: {sorted(missing_samples)}")

    return errors


def evaluate_staleness(data: dict[str, Any], as_of: dt.date) -> list[dict[str, Any]]:
    rows = []
    for rec in data["records"]:
        verified = parse_iso_date(rec["lastVerifiedDate"])
        status = classify_staleness(verified, as_of)
        rows.append(
            {
                "sageSampleId": rec["sageSampleId"],
                "modelId": rec["modelId"],
                "versionTag": rec["versionTag"],
                "lastVerifiedDate": rec["lastVerifiedDate"],
                "lastReviewedBy": rec["lastReviewedBy"],
                "ageDays": (as_of - verified).days,
                "status": status,
            }
        )
    return rows


def format_markdown(rows: list[dict[str, Any]], vendor_feeds: list[dict[str, Any]], as_of: dt.date) -> str:
    lines = [
        f"## Sage Capability Staleness Report (as of {as_of.isoformat()})",
        "",
        "| `sageSampleId` | `modelId` | Last Verified | Reviewed By | Age (days) | Ruled Status (2/4/6m) |",
        "| :--- | :--- | :--- | :--- | ---: | :--- |",
    ]
    for r in rows:
        lines.append(
            f"| `{r['sageSampleId']}` | `{r['modelId']}` | {r['lastVerifiedDate']} | {r['lastReviewedBy']} | {r['ageDays']} | **{r['status']}** |"
        )
    lines.extend(["", "### Per-Vendor Feed Status (`W2`)", ""])
    for vf in vendor_feeds:
        lines.append(f"- **{vf['provider']}:** {vf['feedStatus']}")
    return "\n".join(lines)


def run_self_tests() -> None:
    # 1. Exact calendar-month boundary tests (2/4/6-month owner-ruled ladder)
    base = dt.date(2026, 12, 2)
    assert classify_staleness(base, dt.date(2027, 2, 1)) == "fresh"
    assert classify_staleness(base, dt.date(2027, 2, 2)) == "stale"
    assert classify_staleness(base, dt.date(2027, 4, 1)) == "stale"
    assert classify_staleness(base, dt.date(2027, 4, 2)) == "demoted"
    assert classify_staleness(base, dt.date(2027, 6, 1)) == "demoted"
    assert classify_staleness(base, dt.date(2027, 6, 2)) == "dropped"

    # 2. Month-end clamping (non-leap & leap year)
    assert add_calendar_months(dt.date(2026, 12, 31), 2) == dt.date(2027, 2, 28)
    assert add_calendar_months(dt.date(2027, 12, 31), 2) == dt.date(2028, 2, 29)
    assert classify_staleness(dt.date(2026, 12, 31), dt.date(2027, 2, 27)) == "fresh"
    assert classify_staleness(dt.date(2026, 12, 31), dt.date(2027, 2, 28)) == "stale"

    # 3. Validate real bootstrap registry against real sagecapades.json
    reg = json.loads(DEFAULT_REGISTRY.read_text(encoding="utf-8"))
    errs = validate_registry(reg, DEFAULT_SKIN)
    assert errs == [], f"Bootstrap registry failed validation: {errs}"

    # 4. Negative invariant checks (S1 casing, S6 open domain, unknown != 0, S2 unsourced numeric)
    bad_s1 = json.loads(json.dumps(reg))
    bad_s1["records"][3]["sageSampleId"] = "sage-claude"  # must fail vs sage-Muse
    assert any("S1" in e for e in validate_registry(bad_s1, DEFAULT_SKIN))

    bad_s6 = json.loads(json.dumps(reg))
    bad_s6["records"][0]["capabilityEvidence"][0]["domain"] = "reasoning"
    assert any("S6" in e for e in validate_registry(bad_s6, DEFAULT_SKIN))

    bad_cost = json.loads(json.dumps(reg))
    bad_cost["records"][5]["costFacts"]["inputPer1MTokens"] = 0  # unknown != 0
    assert any("unknown != 0" in e for e in validate_registry(bad_cost, DEFAULT_SKIN))

    bad_s2 = json.loads(json.dumps(reg))
    bad_s2["records"][0]["accessFacts"]["sourceUrl"] = None
    assert any("S2" in e for e in validate_registry(bad_s2, DEFAULT_SKIN))

    print("check_sage_staleness self-test: ALL PASSED (15 assertions, 0 failures)")


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate and check staleness of Sage capability registry.")
    parser.add_argument("--registry", type=pathlib.Path, default=DEFAULT_REGISTRY)
    parser.add_argument("--skin", type=pathlib.Path, default=DEFAULT_SKIN)
    parser.add_argument("--as-of", type=str, default=None, help="ISO date YYYY-MM-DD (default: today UTC)")
    parser.add_argument("--format", choices=("json", "markdown"), default="markdown")
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()

    if args.self_test:
        run_self_tests()
        return 0

    data = json.loads(args.registry.read_text(encoding="utf-8"))
    errors = validate_registry(data, args.skin if args.skin.exists() else None)
    if errors:
        for err in errors:
            print(f"ERROR: {err}", file=sys.stderr)
        return 1

    as_of = parse_iso_date(args.as_of) if args.as_of else dt.datetime.now(dt.timezone.utc).date()
    rows = evaluate_staleness(data, as_of)
    if args.format == "json":
        print(json.dumps({"asOf": as_of.isoformat(), "records": rows, "vendorFeeds": data.get("vendorFeeds", [])}, indent=2))
    else:
        print(format_markdown(rows, data.get("vendorFeeds", []), as_of))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
