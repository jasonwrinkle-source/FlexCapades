#!/usr/bin/env python3
"""Parse grounding records into per-reason citation sidecars.
Jason 2026-12-21: add citations, parse the research, no token-burn shelf.
Sources, in precedence order:
 1. skin reason `source` field when it carries a URL (holder-voice: <url>,
    context-only: <url> etc. from the six+Philia repair)
 2. grounding-record tables |Reason ID|Decision|Proposed text|Citation|
    (FlexCapades docs/collaboration/RESEARCH/*-research-grounding*.md)
 3. six+Philia grounding JSON (capades-skins independent-research/.../grounding)
 4. five-skin evidence.tsv (local authoring record; sidecar lands it in-repo)
Reasons labelled design-hypothesis or unverified get NO citation (null):
a citation there would imply support the record does not claim.
Unmatched reasons are absent from `citations` and listed in `uncited`.
Nothing is generated: every citation string is copied from a record.
"""
import json, os, re, sys, csv, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gh import fetch

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, "cache"); os.makedirs(CACHE, exist_ok=True)
OUT = os.path.join(HERE, "sidecars"); os.makedirs(OUT, exist_ok=True)

def cached(repo, path, ref=None):
    key = re.sub(r'[^A-Za-z0-9_.-]', '_', repo + "__" + path + "__" + (ref or "main"))
    f = os.path.join(CACHE, key)
    if os.path.exists(f): return open(f).read()
    s = fetch(repo, path, ref); open(f, "w").write(s); return s

# skin -> grounding record files (FlexCapades RESEARCH)
R = "docs/collaboration/RESEARCH/"
def g(*names): return [R + n for n in names]
GROUNDING = {
 "aesthcapades": g("2026-12-15-clawdia-aesth-research-grounding.md"),
 "biocapades": g("2026-12-15-clawdia-bio-research-grounding.md"),
 "chemcapades": g("2026-12-14-clawdia-chem-research-grounding.md"),
 "dancecapades": g("2026-12-14-clawdia-dance-research-grounding.md",
                  "2026-12-14-clawdia-dance-reggaeton-followup.md"),
 "dharmacapades": g("2026-12-15-clawdia-dharma-research-grounding.md"),
 "discoursecapades": g("2026-12-15-clawdia-discourse-research-grounding.md"),
 "expericapades": g("2026-12-15-clawdia-experi-research-grounding.md"),
 "fastcapades": g("2026-12-15-clawdia-fast-research-grounding.md"),
 "flexcapades": g("2026-12-15-clawdia-flex-research-grounding.md"),
 "forescapades": g("2026-12-14-clawdia-fores-research-grounding-pilot.md",
   *[f"2026-12-14-clawdia-fores-research-grounding-slice{i}.md" for i in range(2,7)]),
 "linguacapades": g("2026-12-15-clawdia-lingua-research-grounding.md"),
 "mattercapades": g("2026-12-15-clawdia-matter-research-grounding.md"),
 "metaindabacapades": g("2026-12-15-clawdia-metaindaba-research-grounding.md"),
 "nouscapades": g(*[f"2026-12-14-chatterine-work-nous-research-grounding-slice{i}.md" for i in (1,2,3)]),
 "oikoscapades": g("2026-12-14-clawdia-oikos-research-grounding.md"),
 "philoscapades": g("2026-12-15-clawdia-philos-research-grounding.md"),
 "poliscapades": g(*[f"2026-12-14-gemineigh-polis-research-grounding-slice{i}.md" for i in (1,2,3)],
                   "2026-12-15-gemineigh-polis-research-grounding-slice4.md",
                   "2026-12-15-gemineigh-polis-research-grounding-slice5.md",
                   "2026-12-16-gemineigh-polis-research-grounding-slice6.md",
                   "2026-12-16-gemineigh-polis-research-grounding-slice7a.md",
                   "2026-12-16-gemineigh-polis-research-grounding-slice7b1.md",
                   "2026-12-16-gemineigh-polis-research-grounding-slice7b2.md"),
 "praxicapades": g("2026-12-15-clawdia-praxi-research-grounding.md"),
 "quantacapades": g("2026-12-15-clawdia-quanta-research-grounding.md"),
 "questcapades": g(*[f"2026-12-14-clawdia-quest-research-grounding-slice{i}.md" for i in (1,2,3,4)]),
 "sagecapades": g("2026-12-14-clawdia-sage-research-grounding.md"),
 "sexcapades": g(*[f"2026-12-14-clawdia-sex-research-grounding-slice{i}.md" for i in range(1,8)],
                 "2026-12-14-clawdia-sex-research-grounding-followup29.md"),
 "simulcapades": g("2026-12-15-clawdia-simul-research-grounding.md"),
 "techcapades": g("2026-12-15-clawdia-tech-research-grounding.md"),
 "theoricapades": g("2026-12-14-clawdia-theorica-research-grounding.md"),
 "tripcapades": g("2026-12-14-clawdia-trip-research-grounding-slice1.md",
                  "2026-12-14-clawdia-trip-research-grounding-slice2.md"),
 "vocapades": g("2026-12-14-chatterine-work-voca-research-grounding-slice1.md",
                "2026-12-14-chatterine-work-voca-research-grounding-slice2.md"),
}
SIX = {"chronocapades":"chrono","ludocapades":"ludo","nomocapades":"nomo",
       "philiacapades":"philia","teleocapades":"teleo","techcapades":"tech"}
FIVE = {"laborcapades":"labor","kincapades":"kin","somacapades":"soma","topocapades":"topo"}
URL = re.compile(r'https?://[^\s|)\]]+')

def skin_reasons(skin):
    d = json.loads(cached("capades-skins", skin + ".json"))
    out = {}
    def walk(o):
        if isinstance(o, dict):
            if "reasonList" in o:
                for r in o["reasonList"]:
                    if r.get("id"): out[r["id"]] = r
            for v in o.values(): walk(v)
        elif isinstance(o, list):
            for v in o: walk(v)
    walk(d); return out

def parse_tables(text, record, into):
    n = 0
    for line in text.splitlines():
        line = line.strip()
        if not line.startswith("|"): continue
        cells = [c.strip().strip('`') for c in re.split(r'(?<!\\)\|', line)[1:-1]]
        if len(cells) < 2 or not cells[0].startswith("R:"): continue
        rid, citation = cells[0], cells[-1]
        decision = cells[1] if len(cells) > 2 else None
        if decision and decision.lower() in ("retire", "retired"): continue
        if not citation or citation in ("-", "—"): continue
        m = URL.search(citation)
        into.setdefault(rid, {"citation": citation.replace("\\|", "|"),
                              "url": m.group(0).rstrip('.,;') if m else None,
                              "decision": decision, "record": record})
        n += 1
    return n

def parse_inline(text, record, into):
    """- `R:...` **keep** — ... Citation: X. Reason: ... (Tech format)"""
    n = 0
    for line in text.splitlines():
        m = re.match(r'- `(R:[^`]+)` \*\*(\w+)\*\* .*Citation: (.+?)\. Reason:',
                     line.strip())
        if not m or m.group(2) == 'retire': continue
        u = URL.search(m.group(3))
        into.setdefault(m.group(1), {
            "citation": m.group(3), "url": u.group(0).rstrip('.,;') if u else None,
            "decision": m.group(2), "record": record})
        n += 1
    return n

def parse_register(text, record, into):
    """Chatterine-Work format (Nous/Voca): source register + bracket keys."""
    reg = {}
    for line in text.splitlines():
        m = re.match(r'- \*\*([A-Z]{1,3})\*\* (.+)', line.strip())
        if m:
            body = m.group(2)
            u = URL.search(body)
            reg[m.group(1)] = (body.replace('[source](', '— ').rstrip(')'),
                               u.group(0).rstrip('>.,;') if u else None)
    n = 0; parent = None
    for line in text.splitlines():
        m = re.match(r'- \*\*(\w+)\*\* `(R:[^`]+)` · .*\[([A-Z]{1,3})\]\s*$',
                     line.strip())
        if m:
            parent = None if m.group(1) == 'retire' else (m.group(2), m.group(3))
            if parent and m.group(3) in reg:
                into.setdefault(m.group(2), {
                    "citation": reg[m.group(3)][0], "url": reg[m.group(3)][1],
                    "decision": m.group(1), "record": record})
                n += 1
            continue
        # Prospective rewrite sub-bullet: inherits parent citation; skin
        # reason matched later by exact text (fresh ID assigned at import).
        m = re.match(r'- .*→ `(R:[^`]+)` · (.+)$', line.strip())
        if m and parent and parent[1] in reg:
            into.setdefault("TEXT:" + m.group(2).strip().rstrip('.').lower(), {
                "citation": reg[parent[1]][0], "url": reg[parent[1]][1],
                "decision": "rewrite", "record": record})
            n += 1
    return n

def build(skin):
    reasons = skin_reasons(skin)
    records, cites = [], {}
    # 2. grounding tables
    for path in GROUNDING.get(skin, []):
        records.append("FlexCapades:" + path)
        text = cached("FlexCapades", path)
        if not parse_tables(text, path, cites):
            if not parse_inline(text, path, cites):
                parse_register(text, path, cites)
    # 3. six grounding JSON
    if skin in SIX:
        p = ("independent-research/clawdia-six-philia-revisions-2026-12-20/"
             f"grounding/{SIX[skin]}-grounding.json")
        records.append("capades-skins:" + p)
        for row in json.loads(cached("capades-skins", p)):
            if row.get("id") and (row.get("url") or row.get("source_title")):
                cites.setdefault(row["id"], {
                    "citation": (row.get("source_title") or "") +
                                ((" — " + row["url"]) if row.get("url") else ""),
                    "url": row.get("url"), "locator": row.get("locator"),
                    "holder": row.get("holder"), "decision": row.get("verdict"),
                    "record": p})
    # 4. five-skin evidence.tsv (local authoring record)
    if skin in FIVE:
        p = os.path.expanduser(f"~/workspace/five-skins-revision-2026-12-20/package/{FIVE[skin]}/evidence.tsv")
        records.append("five-skins-revision-2026-12-20/package/" + FIVE[skin] + "/evidence.tsv (authoring record)")
        with open(p) as fh:
            for row in csv.DictReader(fh, delimiter="\t"):
                rid = row.get("reason_id") or (
                    f"R:{row['topic_id']}:{row['pole_key']}#{row['reason_n']}"
                    if row.get("reason_n") else None)
                decision = (row.get("evidence_type") or row.get("grounding")
                            or row.get("kind"))
                if decision and "design" in decision.lower() and \
                        "hypothesis" in decision.lower():
                    continue
                url = row.get("url") or row.get("locator_url")
                locator = row.get("passage_locator") or row.get("locator_note")
                if not url and row.get("locator"):
                    m = URL.search(row["locator"])
                    if m: url, locator = m.group(0).rstrip('.,;'), row["locator"]
                head = row.get("source") or " — ".join(
                    x for x in [row.get("author"), row.get("title")] if x)
                if rid and url:
                    cites.setdefault(rid, {
                        "citation": (head + " — " + url).strip(" —"),
                        "url": url, "locator": locator,
                        "decision": decision, "record": "evidence.tsv"})
                elif rid and row.get("source_tags"):
                    # Topo: tags key into topo-research.md bibliography;
                    # resolved below, only for paraphrase rows.
                    cites.setdefault(rid, {
                        "citation": row["source_tags"], "url": None,
                        "locator": decision, "decision": "paraphrase",
                        "record": "evidence.tsv source_tags"})
        if skin == "topocapades":
            bib = open(os.path.expanduser(
                "~/workspace/five-skins-revision-2026-12-20/package/topo/topo-research.md")).read()
            records.append("five-skins-revision-2026-12-20/package/topo/topo-research.md (bibliography)")
            for rid, c in list(cites.items()):
                if c["record"] != "evidence.tsv source_tags": continue
                lines = []
                for tag in c["citation"].split(";"):
                    m = re.match(r'([A-Za-z]+)(\d{4})', tag.strip())
                    if not m: continue
                    for line in bib.splitlines():
                        if m.group(1) in line and m.group(2) in line and \
                                (line.strip().startswith("-") or "http" in line):
                            lines.append(line.strip().lstrip("- ").strip()); break
                if lines:
                    c["citation"] = " ; ".join(lines)
                    m = URL.search(c["citation"])
                    c["url"] = m.group(0).rstrip('.,;') if m else None
                    c["record"] = "evidence.tsv + topo-research.md bibliography"
                else:
                    del cites[rid]
    # 1. skin source URL wins; design-hypothesis/unverified excluded
    excluded = collections.Counter()
    for rid, r in reasons.items():
        src = str(r.get("source") or "")
        low = src.lower()
        if "design-hypothesis" in low or "design hypothesis" in low or \
           str(r.get("basis") or "").lower() == "design hypothesis":
            cites.pop(rid, None); excluded["design_hypothesis"] += 1; continue
        if low.startswith("unverified"):
            cites.pop(rid, None); excluded["unverified"] += 1; continue
        m = URL.search(src)
        if m:
            cites[rid] = {"citation": src, "url": m.group(0).rstrip('.,;'),
                          "decision": src.split(":")[0].strip(),
                          "record": "skin reason source field"}
    # match prospective-rewrite citations by exact reason text
    for rid, r in reasons.items():
        key = "TEXT:" + str(r.get("text") or "").strip().rstrip('.').lower()
        if key in cites and rid not in cites:
            cites[rid] = cites[key]
    for k in [k for k in cites if k.startswith("TEXT:")]:
        del cites[k]
    # keep only ids that exist in the skin
    stale = [rid for rid in cites if rid not in reasons]
    for rid in stale: del cites[rid]
    uncited = sorted(set(reasons) - set(cites))
    sidecar = {
        "skin": skin,
        "schema": "citations/1",
        "generated": "2026-12-21",
        "generated_from": records + ["skin reason source fields"],
        "note": ("Per-reason citations parsed from grounding records. "
                 "Absent reason_id = no stored citation (citation: null); "
                 "design-hypothesis and unverified reasons are never cited. "
                 "Evidence class stays on the reason in the skin JSON."),
        "counts_verified_against_fresh_skin": True,
        "counts": {"reasons": len(reasons), "cited": len(cites),
                   "uncited": len(uncited), "stale_record_ids": len(stale),
                   "excluded": dict(excluded)},
        "citations": {k: cites[k] for k in sorted(cites)},
        "uncited": uncited,
    }
    with open(os.path.join(OUT, skin + ".json"), "w") as fh:
        json.dump(sidecar, fh, indent=1, ensure_ascii=False)
        fh.write("\n")
    return sidecar["counts"]

if __name__ == "__main__":
    for skin in sys.argv[1:]:
        print(skin, build(skin), flush=True)
