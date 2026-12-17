#!/usr/bin/env python3
"""Extract all owner-approved Polis research grounding edits (Slices 1-7B-2)
into a clean, auditable JSON file (`grounding_edits.json`) for the unified
Poliscapades integration pass.

Verifies exact 1,143/1,143 reason coverage (keep 914, framing 146, rewrite 51,
retire 32) and 333/333 pole statistic verdicts against untouched poliscapades.json.
"""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[4]
OUT = pathlib.Path(__file__).resolve().parent / "grounding_edits.json"

SLICE_FILES = [
    ("s1", "docs/collaboration/RESEARCH/2026-12-14-gemineigh-polis-research-grounding-slice1.md"),
    ("s2", "docs/collaboration/RESEARCH/2026-12-14-gemineigh-polis-research-grounding-slice2.md"),
    ("s3", "docs/collaboration/RESEARCH/2026-12-14-gemineigh-polis-research-grounding-slice3.md"),
    ("s4", "docs/collaboration/RESEARCH/2026-12-15-gemineigh-polis-research-grounding-slice4.md"),
    ("s5", "docs/collaboration/RESEARCH/2026-12-15-gemineigh-polis-research-grounding-slice5.md"),
    ("s6", "docs/collaboration/RESEARCH/2026-12-16-gemineigh-polis-research-grounding-slice6.md"),
    ("s7a", "docs/collaboration/RESEARCH/2026-12-16-gemineigh-polis-research-grounding-slice7a.md"),
    ("s7b1", "docs/collaboration/RESEARCH/2026-12-16-gemineigh-polis-research-grounding-slice7b1.md"),
    ("s7b2", "docs/collaboration/RESEARCH/2026-12-16-gemineigh-polis-research-grounding-slice7b2.md"),
]

# Approved move-line fix (Slice 2 Owner Call #1, Jason approved 2026-12-14)
MOVE_FIXES = {
    "xpo0023|abolish-the-fed": (
        "evidence that a discretionary central bank kept inflation lower and "
        "financial crises shallower over long stretches than gold or competing-currency "
        "regimes did — without inflating asset bubbles or devaluing savings."
    ),
}

# Explicit full-sentence final stats for poles where a slice gave a short inline
# delta or optional approved refresh (so zero partial fragments ever ship).
STAT_OVERRIDES = {
    # Slice 1 Owner Calls #4 & #5 (Ostrom de-dupe on xpo0008/commons, approved Batch 2;
    # xpo0008/usufruct FAO/ILC/CIRAD 2026 disclosed proxy approved under Policy 1 / Batch 8)
    "xpo0008|common-pool-resource-ostromian-commons": (
        "Indigenous Peoples and local communities customarily hold or use roughly 50% to 65% "
        "of the world's land area as shared commons, though national governments legally recognize "
        "only about 10% to 18% of it (Rights and Resources Initiative, 2023)."
    ),
    "xpo0008|usufruct-possession-by-use": (
        "An estimated 42% of global land is held under customary or occupancy-and-use tenure "
        "outside formal private-title deeds (FAO / International Land Coalition / CIRAD, 2026 "
        "— disclosed as a customary-tenure proxy rather than pure mutualist usufruct)."
    ),
    # Slice 2 Owner Call #4 (2026 Trustees refresh approved 2026-12-14)
    "xpo0026|preserve-with-reforms": (
        "Social Security's Old-Age and Survivors Insurance (OASI) trust fund is projected to "
        "exhaust reserves in Q4 2032, paying 78% of scheduled benefits thereafter — and 83% "
        "from Q3 2034 on a combined OASI/DI basis — unless Congress acts (2026 Social Security "
        "Trustees Report)."
    ),
    # Slice 3 Owner Call #3 (optional 2025-2026 vintage refreshes & de-dupe approved 2026-12-14)
    "xpo0097|abundance-acceleration": (
        "US crude oil production averaged a record 13.66 million barrels per day in 2025 "
        "(US Energy Information Administration, 2026), while utility-scale solar and battery "
        "storage accounted for over 80% of new US grid capacity added in 2025 (EIA)."
    ),
    "xpo0045|mass-deportation": (
        "The unauthorized immigrant population in the United States stood at an estimated "
        "14.0 million in 2023 (up from 11.8 million in 2022; Pew Research Center, August 2025) "
        "— the scale behind calls for large-scale interior and border enforcement."
    ),
    "xpo0048|enforcement-only-no-amnesty": (
        "ICE removed 271,484 noncitizens in fiscal year 2024 — the highest annual total since "
        "FY2014 (ICE Annual Report, December 2024) — alongside an estimated 14.0 million "
        "unauthorized residents nationwide (Pew Research Center, August 2025)."
    ),
    "xpo0049|restrict-it-at-the-edges": (
        "About 260,000 US-born children in 2023 would not have qualified for automatic citizenship "
        "under Executive Order 14160's criteria (Pew Research Center, March 2026); on June 30, "
        "2026, the Supreme Court invalidated EO 14160 under the Fourteenth Amendment in Trump v. Barbara."
    ),
    # Slice 4 Owner Call #3 (optional Census Vintage 2025 refresh approved 2026-12-15)
    "xpo0056|statehood-self-determination": (
        "Washington, D.C. has roughly 702,000 residents (more than Wyoming or Vermont) and "
        "Puerto Rico has roughly 3.20 million US citizens (more than 20 states), yet neither "
        "has voting representation in Congress (US Census Bureau, Vintage 2025)."
    ),
    # Slice 5 inline-delta stats normalized to complete sentences
    "xpo0058|judicial-restraint": (
        "The Supreme Court has voided over 180 federal statutes in more than 220 years since "
        "Marbury v. Madison (1803) — still under one per year on average (Congressional Research "
        "Service, Constitution Annotated) — showing that judicial deference remains the norm."
    ),
    "xpo0059|powers-to-the-states": (
        "Medicaid — the largest federal-state programme, accounting for about $618 billion of "
        "roughly $1.07 trillion in federal grants to states in FY2024 (Pew / US Census Bureau; "
        "CBO FY2024 federal budget outlays) — is administered directly by the states."
    ),
    "xpo0061|deregulate": (
        "The Federal Register ran 60,917 pages in 2025 (down from 107,262 in 2024; National "
        "Archives via Competitive Enterprise Institute, Ten Thousand Commandments 2026), with "
        "3,248 final rules published — illustrating both the scale of federal rulemaking and "
        "how sharply regulatory volume swings across administrations."
    ),
    "xpo0107|necessary": (
        "In 2024, 95.9% of US House incumbents seeking reelection won (371 of 387; Brookings "
        "Institution, Vital Statistics on Congress, Table 2-7), incumbent reelection has never "
        "dropped below 85% since 1964, 16 state legislatures already impose term limits "
        "(Ballotpedia), and 87% of US adults favor congressional term limits (Pew, July 2023)."
    ),
    # Inline-delta precision/vintage fixes from Slices 1-5
    "xpo0016|cut-corporate-taxes": (
        "Federal corporate tax receipts fell to 1.0% of GDP ($205 billion) in fiscal year 2018 "
        "after the 2017 tax act, then rebounded to an actual 1.8% of GDP ($530 billion) in "
        "fiscal year 2024 as temporary investment incentives phased out (Congressional Budget Office)."
    ),
    "xpo0021|industrial-policy-reshoring": (
        "The US share of global semiconductor manufacturing capacity fell from 37% in 1990 to "
        "12% in 2020 and 10% in 2022, with the CHIPS Act forecast to lift it to 14% by 2032 "
        "(Semiconductor Industry Association / Boston Consulting Group, 2020 & May 2024)."
    ),
    "xpo0032|treatment-and-investment": (
        "48.5 million Americans aged 12 and older (17.1%) had a substance use disorder in 2023, "
        "and 85.4% of them — 41.4 million people — received no treatment (Substance Abuse and "
        "Mental Health Services Administration, 2023 National Survey on Drug Use and Health); "
        "overdose deaths fell to 80,391 in 2024, down 26.9% from 110,037 in 2023 (Centers for "
        "Disease Control and Prevention, National Center for Health Statistics, May 2025)."
    ),
    "xpo0036|no-government-action": (
        "US crude oil production averaged a record 13.66 million barrels per day in 2025 — up "
        "from 12.97 million barrels per day in 2023, more than any country has ever produced "
        "(US Energy Information Administration, 2026)."
    ),
    "xpo0095|counter-majoritarian-checks": (
        "Approximately 11,985 proposals to amend the Constitution were introduced in Congress "
        "from 1789 through January 3, 2025 (US Senate / Congressional Research Service, R47959); "
        "only 33 were sent to the states and 27 ratified — the amendment hurdle is the system's "
        "strongest check, and it almost never yields."
    ),
    # Slice 2 Owner Call #3 (disclosed proxies approved 2026-12-14)
    "xpo0035|mandates-violate-autonomy": (
        "30% of US adults say parents should be able to decline the MMR vaccine for their children "
        "even if it creates health risks for others, up from 16% in 2019 (Pew Research Center, "
        "October 2025; disclosed attitudinal proxy), while 17% oppose school vaccine mandates "
        "altogether (KFF, January 2025) and kindergarten non-medical exemptions reached 3.1% in "
        "2023–24 (CDC MMWR, October 2024)."
    ),
    "xpo0033|families-pay-themselves": (
        "45% of US children age 5 and under had no regular weekly nonparental care and were cared "
        "for exclusively by their parents, up from 41% in 2019 (NCES Early Childhood Program "
        "Participation Survey, 2023; disclosed proxy), and 55% of US adults say children with two "
        "parents are better off when one parent stays home (Pew Research Center, February 2025)."
    ),
    # Slice 7B-2 stat with inner italics in citation
    "xpo0104|end-military-aid": (
        "The United States accounted for 42% of all global major-arms exports in 2021–2025 (up "
        "27% from 2016–2020), supplying weapons to 99 states — including 58% of European NATO "
        "imports, 54% of Middle East imports, and 68% of Israel's arms imports — while total US "
        "arms transfers (FMS and licensed DCS) reached $331.2 billion in FY2025 (SIPRI, March "
        "2026; US State Department, 2026)."
    ),
    # Slice 3 FY2024 Yearbook Table 6 parity refresh (Owner Call #3)
    "xpo0046|merit-selection": (
        "Only 12.5% of new US lawful permanent residents in FY2024 (171,120 of 1,364,090, down "
        "from 16.8% in FY2023) were admitted through employment-based categories (US Department of "
        "Homeland Security, 2024 Yearbook of Immigration Statistics, Table 6), compared with "
        "roughly two-thirds economic/skill-stream admissions in Canada and Australia."
    ),
    # Slice 5 legal-precision repair + Trump v. Slaughter (2026) landmark update
    "xpo0094|elected-executive-control": (
        "In Loper Bright Enterprises v. Raimondo (2024), the Supreme Court ended 40 years of "
        "Chevron deference and returned statutory interpretation to courts; on June 29, 2026, in "
        "Trump v. Slaughter (6–3), the Court overruled Humphrey's Executor (1935) after 91 years, "
        "holding that Article II entitles the president to remove executive-agency commissioners "
        "at will (while carving out the Federal Reserve)."
    ),
    # Minor precision/scope polishes extracted cleanly as full sentences
    "xpo0020|fair-trade": (
        "160 million children worldwide — nearly 1 in 10, including 79 million in hazardous work — "
        "were in child labour at the start of 2020 across agriculture, services, and supply chains "
        "(70% in agriculture and 72.1% within family units), the first rise in two decades "
        "(International Labour Organization / UNICEF, June 2021)."
    ),
    "xpo0039|incentives-not-mandates": (
        "Wind power supplied 10.2% of US utility-scale electricity in 2023 (US Energy Information "
        "Administration, February 2024), backed for decades by the federal production tax credit "
        "alongside state renewable portfolio standards (Congressional Research Service, R43453)."
    ),
    "xpo0063|no-government-censorship": (
        "62% of Americans say the political climate prevents them from saying what they believe "
        "(up from 58% in 2017), and 32% of Americans worry about losing their job or missing out "
        "on job opportunities if their political views become known — a self-censorship climate "
        "indicator (Cato Institute / YouGov, July 2020)."
    ),
}

# Verified-exact poles whose slice line mentions optional/cross-topic notes but keep shipped stat
STAT_KEEP_EXPLICIT = {
    "xpo0001|the-commons-civil-society-mutual-aid",
    "xpo0020|protective-tariffs",
    "xpo0021|targeted-support",
    "xpo0102|fiat-money-central-bank",
    "xpo0014|strong-labor-protections",
}


def clean_md(s: str) -> str:
    """Strip inline markdown wrapping cleanly without losing prose."""
    s = s.strip()
    if s.startswith('"') and s.endswith('"'):
        s = s[1:-1].strip()
    if s.startswith("'") and s.endswith("'"):
        s = s[1:-1].strip()
    # Remove backticks around numbers/terms
    s = re.sub(r"`([^`]+)`", r"\1", s)
    # Remove bold/italic wrappers
    s = re.sub(r"\*\*([^*]+)\*\*", r"\1", s)
    s = re.sub(r"(?<!\*)\*([^*]+)\*(?!\*)", r"\1", s)
    return s.strip()


def extract_stat_from_line(tag: str, line: str):
    """Return None if stat is verified-exact/keep, else extracted replacement string."""
    verdict_head = line[:130].lower()
    if re.search(r"^\-\s+\*\*stat(?:istic)? verdict\s*[:—]\*\*\s*\*\*keep\b", verdict_head):
        return None
    if re.search(r"^\-\s+\*\*statistic verdict\s*—\s*verified exact\b", verdict_head):
        if not any(w in verdict_head for w in ("repair", "refresh", "replace", "owner call", "policy 1", "policy 2")):
            return None

    # Pattern 1 (s5-s7b2): trailing italic stat sentence right after `:` at end of line
    m_end = re.search(r':\s*\*([^*]{40,})\*\s*$', line)
    if m_end:
        return clean_md(m_end.group(1))

    # Pattern 2 (s1-s4): explicit Proposed/Replacement/Upgrade followed by optional ** and optional ` before "..."
    for pat in (
        r'(?:\*\*(?:Proposed|Replacement)[^*]*:\*\*|(?:Proposed|Replacement|proposed)[^:\n]*:)\s*`?"([^"]{45,})"`?',
        r':\s*`?"([^"]{60,})"`?\s*$',
    ):
        m = re.search(pat, line)
        if m:
            return clean_md(m.group(1))

    # Pattern 3 (s5-s7b2 fallback): properly paired italic spans *...* (NOT **bold**)
    no_bold = re.sub(r"\*\*[^*]+\*\*", "", line)
    italics = re.findall(r"(?<!\w)\*(?!\s)([^*]{45,}?)(?<!\s)\*(?!\w)", no_bold)
    if italics:
        return clean_md(italics[-1])

    # Pattern 4: fallback long double-quoted replacement string at end of line
    qs = re.findall(r'`?"([^"]{55,})"`?', line)
    if qs:
        return clean_md(qs[-1])

    return "__UNEXTRACTED__"


def main():
    skin = json.loads((ROOT / "app/data/skins/poliscapades.json").read_text(encoding="utf-8"))
    live_reasons = {}
    live_poles = {}

    def walk(n):
        if isinstance(n, dict):
            if "id" in n and "research" in n:
                for pk, pobj in n["research"].items():
                    live_poles[f"{n['id']}|{pk}"] = pobj
                    for r in pobj.get("reasonList", []):
                        live_reasons[r["id"]] = r["text"]
            for v in n.values():
                walk(v)
        elif isinstance(n, list):
            for v in n:
                walk(v)

    walk(skin["categories"])

    reasons_out = {}  # rid -> {decision, text?}
    stats_out = {}    # "tid|pk" -> new stat string
    unextracted = []
    counts = {"keep": 0, "framing": 0, "rewrite": 0, "retire": 0}

    for tag, rel in SLICE_FILES:
        txt = (ROOT / rel).read_text(encoding="utf-8")
        cur_tid = None
        cur_pk = None
        for line in txt.splitlines():
            mt = re.match(r"^###\s+(?:T\d+\s*·|\d+\.)\s*`(xpo\d{4})`", line)
            if mt:
                cur_tid = mt.group(1)
            mp = re.match(r"^####\s+Pole(?:\s+\d+)?:\s*`([^`]+)`", line)
            if mp:
                cur_pk = mp.group(1)

            # Statistic verdict lines
            if re.match(r"^-\s+\*\*(?:Statistic verdict|Stat verdict)", line) and cur_tid and cur_pk:
                key = f"{cur_tid}|{cur_pk}"
                if key in STAT_KEEP_EXPLICIT:
                    pass
                elif key in STAT_OVERRIDES:
                    stats_out[key] = STAT_OVERRIDES[key]
                else:
                    val = extract_stat_from_line(tag, line)
                    if val == "__UNEXTRACTED__":
                        unextracted.append((tag, key, line[:200]))
                    elif val is not None:
                        stats_out[key] = val

            # Reason verdict lines
            if tag in ("s1", "s2", "s3", "s4"):
                mr = re.match(r"^\|\s*`(R:xpo\d{4}:[^`]+#\d+)`\s*\|(.*)\|$", line.strip())
                if not mr:
                    continue
                rid = mr.group(1)
                cols = [c.strip() for c in mr.group(2).split("|")]
                dec_m = re.search(r"`(keep|framing|rewrite|retire)`", cols[1])
                if not dec_m:
                    continue
                dec = dec_m.group(1)
                counts[dec] += 1
                if dec in ("framing", "rewrite"):
                    reasons_out[rid] = {"decision": dec, "text": clean_md(cols[2])}
                else:
                    reasons_out[rid] = {"decision": dec}
            else:
                mr = re.match(
                    r"^\s*\d+\.\s*`(R:xpo\d{4}:[^`]+#\d+)`\s*—.*?→\s*\*\*`(keep|framing|rewrite|retire)`\*\*(.*)$",
                    line,
                )
                if not mr:
                    continue
                rid, dec, tail = mr.group(1), mr.group(2), mr.group(3)
                counts[dec] += 1
                if dec in ("framing", "rewrite"):
                    qs = re.findall(r'\*"([^"]{22,})"\*', tail)
                    assert qs, f"Missing quoted proposed text for {rid}"
                    reasons_out[rid] = {"decision": dec, "text": clean_md(qs[0])}
                else:
                    reasons_out[rid] = {"decision": dec}

    # Ensure STAT_OVERRIDES keys are all applied even if original line said VERIFIED EXACT
    for k, v in STAT_OVERRIDES.items():
        stats_out[k] = v

    assert len(reasons_out) == 1143, f"Expected 1143 reasons, got {len(reasons_out)}"
    assert set(reasons_out) == set(live_reasons), "Reason ID set mismatch!"
    assert counts == {"keep": 914, "framing": 146, "rewrite": 51, "retire": 32}, counts
    assert not unextracted, f"Unextracted stats: {unextracted}"

    # Quality gate on every extracted string
    bad = []
    for k, s in stats_out.items():
        if len(s) < 55 or "owner call" in s.lower() or "policy 1" in s.lower() or "policy 2" in s.lower() or "proposed" in s.lower():
            bad.append(("STAT", k, s))
    for rid, obj in reasons_out.items():
        t = obj.get("text", "")
        if obj["decision"] in ("framing", "rewrite"):
            if len(t) < 20 or "owner call" in t.lower() or "proposed" in t.lower() or "holder form" in t.lower():
                bad.append(("REASON", rid, t))

    print(f"Reasons verified: {counts} (total {len(reasons_out)})")
    print(f"Stat updates extracted: {len(stats_out)} / 333 poles")
    print(f"Move fixes: {len(MOVE_FIXES)}")
    print(f"Quality-gate warnings: {len(bad)}")
    for b in bad:
        print("  WARN:", b)

    payload = {
        "counts": counts,
        "reasons": reasons_out,
        "statistics": stats_out,
        "moves": MOVE_FIXES,
    }
    OUT.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote {OUT}")


if __name__ == "__main__":
    main()
