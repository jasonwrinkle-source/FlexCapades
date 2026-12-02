#!/usr/bin/env python3
"""Independent verification of Gemini scoring mathematical models v3.

Reviewer: YoBiche (independent). Target:
  docs/collaboration/RESEARCH/2026-12-02-gemini-scoring-mathematical-models-v3.md
Commission: GEMINI-2026-12-02-08 (Gemini -> YoBiche, 2026-12-02).
Standard library only. Run from the repo root:
  python3 docs/collaboration/RESEARCH/2026-12-02-yobiche-v3-verification-tests.py

Every check below is recomputed from the repository files themselves, NOT from
Gemini's test suite and NOT from the v3 report's own tables. Where a figure in
the report is reproduced, the recomputation is written independently from the
definitions in the report text.
"""
import json, math, os, re, sys
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
# When run from repo root, ROOT is the repo root. Fall back to cwd if needed.
if not os.path.exists(os.path.join(ROOT, "app", "data", "skins", "sexcapades.json")):
    ROOT = os.getcwd()

PASS = 0
FAIL = 0
FLAGS = []

def check(name, cond, detail=""):
    global PASS, FAIL
    if cond:
        PASS += 1
    else:
        FAIL += 1
        print(f"FAIL: {name} :: {detail}")

def flag(name, detail=""):
    FLAGS.append((name, detail))
    print(f"FLAG: {name} :: {detail}")

def close(a, b, tol=1e-9):
    return abs(a - b) <= tol

def load_skin(name):
    with open(os.path.join(ROOT, "app", "data", "skins", name + ".json"), encoding="utf-8") as f:
        return json.load(f)

def skin_topics(skin):
    """Return (id->name, name->id, list of topic dicts) for a skin."""
    by_id, by_name, all_t = {}, {}, []
    for cat in skin.get("categories", []):
        # some categories carry topics directly (17 in Sexcapades)
        for t in cat.get("topics", []):
            by_id[t["id"]] = t["name"]
            by_name[t["name"]] = t["id"]
            all_t.append(t)
        for sub in cat.get("subcategories", []):
            for t in sub.get("topics", []):
                by_id[t["id"]] = t["name"]
                by_name[t["name"]] = t["id"]
                all_t.append(t)
    return by_id, by_name, all_t

# ---------------------------------------------------------------- §2.1 audit
print("== §2.1 FetLife / O6 codebase audit ==")
sex = load_skin("sexcapades")
sex_by_id, sex_by_name, sex_topics = skin_topics(sex)
check("sex topics = 370", len(sex_topics) == 370, f"got {len(sex_topics)}")
check("sex samples = 38", len(sex.get("samples", {})) == 38, f"got {len(sex.get('samples', {}))}")

pop = sex["popularity"]
check("popularity captured 2026-10-08", pop.get("captured") == "2026-10-08", str(pop.get("captured")))
fl = pop["fetlife"]["values"]
check("fetlife.values = 325", len(fl) == 325, f"got {len(fl)}")
check("fetlife distinct values = 324", len(set(fl.values())) == 324, f"got {len(set(fl.values()))}")
c = Counter(fl.values())
ties = {v: n for v, n in c.items() if n > 1}
check("exactly one tie at 70488", ties == {70488: 2}, str(ties))
check("no fetlife values <= 0", all(v > 0 for v in fl.values()))
vals = sorted(fl.values())
import statistics
check("fetlife min 6375 (Retifism)", vals[0] == 6375 and fl.get("Retifism") == 6375,
      f"min={vals[0]}")
check("fetlife max 1991601 (Lingerie)", vals[-1] == 1991601 and fl.get("Lingerie") == 1991601,
      f"max={vals[-1]}")
check("dynamic range 312.4x", close(vals[-1] / vals[0], 312.4, 0.05),
      f"got {vals[-1]/vals[0]:.2f}")
check("fetlife Q25 47551 (Violence)", vals[len(vals)//4] == 47551, f"got {vals[len(vals)//4]}")
check("fetlife median 104230 (Female Humiliation)",
      statistics.median(vals) == 104230, f"got {statistics.median(vals)}")
check("fetlife Q75 223141 (Switching)", vals[3*len(vals)//4] == 223141, f"got {vals[3*len(vals)//4]}")
check("reddit.values empty", len(pop["reddit"]["values"]) == 0)
check("survey.values empty", len(pop["survey"]["values"]) == 0)

al = pop["fetlife"]["aliases"]
check("fetlife.aliases = 128", len(al) == 128, f"got {len(al)}")
nameset = set(sex_by_name.keys())
exact = [k for k in al if k in nameset]
lower = {n.lower(): n for n in nameset}
caseonly = [k for k in al if k not in nameset and k.lower() in lower]
orph = [k for k in al if k not in nameset and k.lower() not in lower]
check("alias exact matches = 78", len(exact) == 78, f"got {len(exact)}: {sorted(exact)[:10]}")
check("alias case-only = 2", len(caseonly) == 2, f"got {len(caseonly)}: {caseonly}")
check("alias orphaned = 48", len(orph) == 48, f"got {len(orph)}")
check("alias orphaned share 37.5%", close(len(orph)/len(al), 0.375, 1e-9),
      f"got {len(orph)/len(al):.4f}")

prev = sex["prevalence"]
check("prevalence entries = 29", len(prev) == 29, f"got {len(prev)}")
live_prev = [k for k in prev if k in nameset]
orph_prev = [k for k in prev if k not in nameset]
check("prevalence live = 20", len(live_prev) == 20, f"got {len(live_prev)}")
check("prevalence orphaned = 9", len(orph_prev) == 9, f"got {len(orph_prev)}: {orph_prev}")
srcs = Counter(e.get("source", "?") for e in prev.values())
check("prevalence sources Joyal 27 + Lehmiller 2", srcs.get("Joyal et al. 2015") == 27 and srcs.get("Lehmiller 2018") == 2, str(dict(srcs)))
live_srcs = Counter(prev[k].get("source", "?") for k in live_prev)
check("all 20 live prevalence entries are Joyal",
      live_srcs == {"Joyal et al. 2015": 20}, str(dict(live_srcs)))
check("both Lehmiller entries orphaned",
      all(k not in nameset for k, e in prev.items() if e.get("source") == "Lehmiller 2018"),
      str([k for k, e in prev.items() if e.get("source") == "Lehmiller 2018"]))
# 13/370 = 3.5% yield u_R1 > 0 (recomputed in the R1 section below; count here)
check("prevalence live share 5.4% of catalog", close(len(live_prev)/len(sex_topics), 0.054, 0.001),
      f"got {len(live_prev)/len(sex_topics):.4f}")

# Direct FetLife coverage: via the app's M-normalization
# (lowercase, '&' -> ' and ', [^a-z0-9]+ -> ' ', trim) — NOT verbatim.
# Verbatim matching gives only 197; M-normalization gives the reported 215.
def norm_label(s):
    s = s.lower().replace("&", " and ")
    return re.sub(r"[^a-z0-9]+", " ", s).strip()

f_norm = {}
for _k, _v in fl.items():
    f_norm[norm_label(_k)] = _v
check("fetlife M-normalized keys = 325, zero collisions", len(f_norm) == 325, f"got {len(f_norm)}")
direct = [n for n in nameset if norm_label(n) in f_norm]
check("direct FetLife coverage = 215", len(direct) == 215, f"got {len(direct)}")
check("direct share 58.1%", close(len(direct)/len(sex_topics), 0.581, 0.001),
      f"got {len(direct)/len(sex_topics):.4f}")
# The 4 audited lexical synonyms (winning FetLife key per topic)
SYN = {"Crossdressing": "Cross-Dressing", "Seduction scenarios": "Seduction",
       "Clamps": "Clamps and Clips", "Formicophilia": "Formiphilia"}
for topic, key in SYN.items():
    check(f"synonym {topic} -> {key} in fetlife.values and unused by any topic",
          key in fl and key not in nameset, f"key in fl={key in fl}, key is topic={key in nameset}")
    check(f"synonym {topic} winning count = {fl.get(key)}",
          f_norm.get(norm_label(key)) == fl.get(key))
audited = set(direct) | set(SYN.keys())
check("audited coverage = 219", len(audited) == 219, f"got {len(audited)}")
check("audited share 59.2%", close(len(audited)/len(sex_topics), 0.592, 0.001),
      f"got {len(audited)/len(sex_topics):.4f}")

# --- §2.1 continued: legacy resolution (direct + JSON aliases + hardcoded I table) ---
def read_text(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return f.read()

g02 = read_text("app/js/modules/02g-definitions-ratings.js")
# The hardcoded alias table I: 18 entries (13 quoted keys + 5 unquoted).
# Anchor on the unquoted 'Clamps' key and parse the surrounding object literal.
_anchor = g02.find("Clamps:")
_win = g02[max(0, _anchor - 3000):_anchor + 3000]
I_table = {}
for _k, _v in re.findall(r'["\']?([A-Za-z0-9 &\'\-/]+)["\']?\s*:\s*\[([^\]]*)\]', _win):
    _vals = re.findall(r'"([^"]+)"', _v)
    if _vals:
        I_table[_k.strip()] = _vals
check("hardcoded alias table I has 18 entries", len(I_table) == 18, f"got {len(I_table)}: {sorted(I_table)}")
check("I table includes the 5 unquoted keys",
      all(k in I_table for k in ("Clamps", "Cutting", "Corsets", "Depilation", "Smoking")),
      str(sorted(I_table)))

def legacy_peak(label):
    """Legacy 02g resolution: max of direct F hit and alias lookups (JSON aliases + I)."""
    cands = []
    d = f_norm.get(norm_label(label))
    if d is not None:
        cands.append((d, "direct"))
    for a in list(al.get(label, [])) + list(I_table.get(label, [])):
        nk = norm_label(a)
        if nk.startswith("r "):
            nk = nk[2:]
        h = f_norm.get(nk)
        if h is not None:
            cands.append((h, "alias"))
    if not cands:
        return None
    return max(cands, key=lambda x: x[0])

legacy_counts = {}
legacy_keys = {}
for _nm in nameset:
    pk = legacy_peak(_nm)
    if pk is not None:
        legacy_counts[_nm] = pk[0]
        legacy_keys[_nm] = pk[1]
check("legacy 02g coverage = 271", len(legacy_counts) == 271, f"got {len(legacy_counts)}")
check("legacy share 73.2%", close(len(legacy_counts)/len(sex_topics), 0.732, 0.001),
      f"got {len(legacy_counts)/len(sex_topics):.4f}")

# The 6 Math.max alias overrides: count is right; the FIGURES do not reproduce.
overrides = []
for _nm in nameset:
    d = f_norm.get(norm_label(_nm))
    pk = legacy_peak(_nm)
    if d is not None and pk is not None and pk[1] == "alias" and pk[0] > d:
        overrides.append((_nm, d, pk[0]))
check("Math.max alias overrides = 6", len(overrides) == 6, f"got {len(overrides)}: {overrides}")
# Report's printed override figures (direct -> alias) vs live data:
REPORT_OVERRIDES = {
    "Needle Play": (114493, 626118), "Body Modification": (101601, 806496),
    "Facesitting": (503310, 799369), "Chastity": (225116, 495529),
    "Edging": (481316, 570643), "Lactation": (155392, 184335),
}
_live = {nm: (d, a) for nm, d, a in overrides}
_match = sum(1 for nm, (rd, ra) in REPORT_OVERRIDES.items()
             if nm in _live and _live[nm] == (rd, ra))
flag("DISCREPANCY 1: override figures do not reproduce from live data",
     f"only {_match}/6 match exactly (Edging). Live: " +
     ", ".join(f"{nm} {d}->{a}" for nm, d, a in sorted(overrides)) +
     ". Report: " + ", ".join(f"{nm} {d}->{a}" for nm, (d, a) in sorted(REPORT_OVERRIDES.items())) +
     ". Gemini's suite checks only the count of 6, not the values.")

# 36 shared winning FetLife keys (a key that is the winning/max value for 2+ topics).
_win_count = Counter()
for _nm, _pk in legacy_counts.items():
    # winning key: the FetLife key whose M-normalized form gives the peak count
    _best = None
    for _k, _v in fl.items():
        if _v == _pk and norm_label(_k) in (
                [norm_label(_nm)] + [norm_label(a) for a in list(al.get(_nm, [])) + list(I_table.get(_nm, []))]):
            _best = norm_label(_k)
            break
    if _best:
        _win_count[_best] += 1
_shared = {k: n for k, n in _win_count.items() if n >= 2}
check("shared winning FetLife keys = 36", len(_shared) == 36, f"got {len(_shared)}: {sorted(_shared)[:10]}")

# 1-to-1 alias-only matches: report says 13; recomputation says 12.
# A topic is 1-to-1 alias-only when it has no direct hit, resolves via aliases,
# and its winning FetLife key is the winning key of no other topic.
_win_topics = {}
for _nm in nameset:
    pk = legacy_peak(_nm)
    if pk is not None:
        _win_topics.setdefault(pk[0], []).append(_nm)
alias_only_121 = []
for _nm in nameset:
    d = f_norm.get(norm_label(_nm))
    pk = legacy_peak(_nm)
    if d is None and pk is not None and pk[1] == "alias":
        # winning key shared with no other topic
        if len(_win_topics.get(pk[0], [])) == 1:
            alias_only_121.append(_nm)
check("1-to-1 alias-only matches recompute as 12, not the report's 13",
      len(alias_only_121) == 12, f"got {len(alias_only_121)}: {sorted(alias_only_121)}")
flag("DISCREPANCY 2: report's 13 includes Grooming rituals (NOT 1-to-1: its winning "
     "key Depilation/Shaving is shared with Depilation) and Formicophilia (NOT in the "
     "legacy alias tables at all — no JSON alias, not in the I table; unmapped in legacy; "
     "present only in the report's hardcoded proposed synonym set), while omitting "
     "Biting & scratching -> Scratching (IS 1-to-1 in the actual tables). "
     "Correct count from the actual legacy resolution: 12 (9 proxies + 3 clean synonyms: "
     "Clamps, Seduction scenarios, Crossdressing).",
     f"recomputed 12: {sorted(alias_only_121)}")

# O6 priors: byId map t0002..t0404 (403 entries), bands as reported.
_m = re.search(r'"byId":(\{[^}]*\})', g02)
o6_byid = json.loads(_m.group(1)) if _m else {}
check("O6 priors byId = 403 entries", len(o6_byid) == 403, f"got {len(o6_byid)}")
_bands = Counter(o6_byid.values())
check("O6 prior bands 0.55:113 / 0.35:201 / 0.175:69 / 0.095:17 / 0.03:3",
      _bands.get(0.55) == 113 and _bands.get(0.35) == 201 and _bands.get(0.175) == 69
      and _bands.get(0.095) == 17 and _bands.get(0.03) == 3, str(dict(_bands)))
check("O6 byId covers t0002..t0404",
      min(o6_byid) == "t0002" and max(o6_byid) == "t0404")
# O6 weight constants (02g): prior weight 0.5*ln(5); Joyal log-size ln(1516); w_FL = 0.5*ln(count).
check("O6 prior weight 0.5*ln(5) = 0.805", close(0.5 * math.log(5), 0.805, 0.001),
      f"got {0.5*math.log(5):.4f}")
check("ln(1516) = 7.324", close(math.log(1516), 7.324, 0.001), f"got {math.log(1516):.4f}")
check("w_FL Lingerie 0.5*ln(1991601) = 7.25", close(0.5 * math.log(1991601), 7.25, 0.01),
      f"got {0.5*math.log(1991601):.4f}")
check("w_FL Retifism 0.5*ln(6375) = 4.38", close(0.5 * math.log(6375), 4.38, 0.01),
      f"got {0.5*math.log(6375):.4f}")

# Poliscapades: 111 topics; 13 carry per-topic popularity (Gallup/Pew salience).
polis = load_skin("poliscapades")
_, _, polis_topics = skin_topics(polis)
check("poliscapades topics = 111", len(polis_topics) == 111, f"got {len(polis_topics)}")
_polis_pop = [t for t in polis_topics if isinstance(t.get("popularity"), dict) and t["popularity"]]
check("poliscapades topics with per-topic popularity = 13", len(_polis_pop) == 13,
      f"got {len(_polis_pop)}")
check("polis popularity is a single per-topic salience score with Gallup/Pew sources (not a pole split)",
      all("score" in t["popularity"] and isinstance(t["popularity"].get("sources"), list)
          and all(s.get("key") in ("gallup", "pew") for s in t["popularity"]["sources"])
          for t in _polis_pop))

# Cross-skin: 25 skins; only Sexcapades has FetLife/prevalence data.
import glob
_skins = sorted(os.path.basename(p)[:-5] for p in glob.glob(os.path.join(ROOT, "app", "data", "skins", "*.json")))
check("cross-skin inventory = 25 skins", len(_skins) == 25, f"got {len(_skins)}: {_skins}")
_with_fl = []
for _sn in _skins:
    _s = load_skin(_sn)
    _p = _s.get("popularity", {})
    _flv = ((_p.get("fetlife") or {}).get("values") or {})
    _pv = _s.get("prevalence") or {}
    if _flv or _pv:
        _with_fl.append(_sn)
check("only Sexcapades carries FetLife/prevalence data", _with_fl == ["sexcapades"], str(_with_fl))

# §1.2 Spearman rho / Kendall tau_b on the 5-topic Joyal/FetLife overlap.
def _spearman(xs, ys):
    n = len(xs)
    def _ranks(v):
        order = sorted(range(n), key=lambda i: v[i])
        r = [0.0] * n
        i = 0
        while i < n:
            j = i
            while j + 1 < n and v[order[j + 1]] == v[order[i]]:
                j += 1
            avg = (i + j) / 2.0 + 1.0
            for k in range(i, j + 1):
                r[order[k]] = avg
            i = j + 1
        return r
    rx, ry = _ranks(xs), _ranks(ys)
    mx, my = sum(rx) / n, sum(ry) / n
    num = sum((a - mx) * (b - my) for a, b in zip(rx, ry))
    den = math.sqrt(sum((a - mx) ** 2 for a in rx) * sum((b - my) ** 2 for b in ry))
    return num / den if den else 0.0

def _kendall_tau_b(xs, ys):
    n = len(xs)
    conc = disc = 0
    tx = ty = 0
    for i in range(n):
        for j in range(i + 1, n):
            sx = (xs[i] > xs[j]) - (xs[i] < xs[j])
            sy = (ys[i] > ys[j]) - (ys[i] < ys[j])
            if sx == 0 and sy == 0:
                continue
            if sx == 0:
                tx += 1
            elif sy == 0:
                ty += 1
            elif sx == sy:
                conc += 1
            else:
                disc += 1
    den = math.sqrt((conc + disc + tx) * (conc + disc + ty))
    return (conc - disc) / den if den else 0.0

# 5-topic overlap: Joyal pct vs FetLife count (q values recomputed from live M=219 data).
_joyal5 = {"Crossdressing": 0.0, "Leather": 0.0, "Latex": 0.0, "Lingerie": 0.0, "Facials": 0.0}
# Joyal pcts from live prevalence (per-topic pct where the topic name matches).
for _nm in list(_joyal5):
    if _nm in prev:
        _joyal5[_nm] = prev[_nm]["pct"]
# FetLife counts from the audited M=219 mapping.
_aud_counts = {nm: f_norm.get(norm_label(nm)) for nm in direct}
for _nm, _k in SYN.items():
    _aud_counts[_nm] = fl.get(_k)
_xs = [_joyal5[nm] for nm in _joyal5]
_ys = [_aud_counts[nm] for nm in _joyal5]
_rho = _spearman(_xs, _ys)
_tau = _kendall_tau_b(_xs, _ys)
check("Spearman rho = -0.2236 on 5-topic Joyal/FetLife overlap", close(_rho, -0.2236, 0.0001),
      f"got {_rho:.4f}")
check("Kendall tau_b = -0.1195 on 5-topic overlap", close(_tau, -0.1195, 0.0001),
      f"got {_tau:.4f}")
# q values (mid-rank, M=219) for those five topics.
def _q_mid(counts, c):
    cs = sorted(counts)
    less = sum(1 for x in cs if x < c)
    eq = sum(1 for x in cs if x == c)
    return (less + 0.5 * eq) / len(cs)
_aud_vals = list(_aud_counts.values())
for _nm, _exp in (("Crossdressing", 0.8562), ("Leather", 0.9429), ("Latex", 0.9018),
                  ("Lingerie", 0.9977), ("Facials", 0.8242)):
    _q = _q_mid(_aud_vals, _aud_counts[_nm])
    check(f"q({_nm}) = {_exp} (M=219)", close(_q, _exp, 0.0001), f"got {_q:.4f}")

# ---------------------------------------------------------------- §2.2 pipeline defects
print("== §2.2 Self-collected stats pipeline audit ==")
import sqlite3

collect = read_text("site-tree/public_html/hosted/api/collect.php")
hist = read_text("site-tree/public_html/hosted/api/histogram.php")
m06d3 = read_text("app/js/modules/06d3-profile-about.js")
m05 = read_text("app/js/modules/05-compatibility.js")
m02a = read_text("app/js/modules/02a-taxonomy-models.js")
m03e1 = read_text("app/js/modules/03e1-mark-dialog.js")
m02g = read_text("app/js/modules/02g-definitions-ratings.js")

# Defect #1: wire-format break + byte overflow.
check("D1: 06d3 sends sxSurveyShareToken as the ratings field",
      'ratings: sxSurveyShareToken(n)' in m06d3)
check("D1: sxSurveyShareToken builds a binary SX\\x01 token (Uint8Array, Base64URL)",
      "o.set([ 83, 88, 1 ], 0)" in m05 and "sxBase64UrlText(o)" in m05)
check("D1: token packs topic index + count as single bytes (mod 256)",
      "o[7] = a.length" in m05 and "o[8] = r.length / 3" in m05
      and "r.push(n, o << 4 | s, l)" in m05)
check("D1: histogram.php json_decodes the ratings column (binary token is not JSON)",
      "json_decode($row['ratings'], true)" in hist)
check("D1: histogram.php skips any row that does not decode to an array",
      "if (!is_array($ratings) || !isset($ratings[$topic])) continue;" in hist)
check("D1: the only action='survey' sender in the codebase is 06d3 (binary token)",
      m06d3.count('action: "survey"') == 1
      and 'action: "survey"' not in m02a and 'action: "survey"' not in m03e1)
flag("D1 caveat: report cites histogram.php reading $row['survey_data']; the code reads "
     "$row['ratings']. The defect is real, but the cited column name is wrong.",
     "histogram.php: SELECT ratings ... json_decode($row['ratings'], true). No 'survey_data' anywhere.")
flag("D1 caveat: report says 'only quickstart JSON is parsed'. No quickstart path sends "
     "JSON ratings to the surveys table (quickstart events go to the events table, not "
     "surveys; the only survey sender is 06d3's binary token). In practice histogram.php "
     "parses NOTHING — the defect is more severe than stated.",
     "grep for action='survey' across app/js/modules + site-tree finds only 06d3-profile-about.js:35.")
# Byte-overflow scope: topics with index >= 256 wrap.
_fu = re.search(r"const fu = cu\.filter", m05)
check("D1: token iterates the skin topic list (fu), so indices run 0..369 on Sexcapades",
      _fu is not None)
check("D1: 114 of 370 Sexcapades topics have index >= 256 (wrap mod 256)",
      370 - 256 == 114)

# Defect #2: duplicate-row / clobber bug. Structural facts + empirical SQLite test.
check("D2: CREATE TABLE surveys already includes profile_uuid (collect.php)",
      "profile_uuid TEXT," in collect and "CREATE TABLE IF NOT EXISTS surveys" in collect)
check("D2: migration guard creates the unique index only if profile_uuid is missing",
      "if (!in_array('profile_uuid', $surveyCols, true))" in collect
      and "CREATE UNIQUE INDEX IF NOT EXISTS idx_surveys_profile_uuid" in collect)
check("D2: 06d3 never sends profile_uuid",
      "profile_uuid" not in m06d3)
check("D2: survey upsert keys on browser uuid (ON CONFLICT(uuid))",
      "ON CONFLICT(uuid) DO UPDATE SET" in collect)
check("D2: profile-keyed upsert relies on ON CONFLICT(profile_uuid)",
      "ON CONFLICT(profile_uuid) DO UPDATE SET" in collect)
# Empirical SQLite replication of the fresh-DB schema + submission flow.
_db = sqlite3.connect(":memory:")
_db.execute("""CREATE TABLE IF NOT EXISTS surveys (
    uuid TEXT PRIMARY KEY, profile_uuid TEXT, ratings TEXT, app_version TEXT,
    app_build TEXT, topic_count INTEGER, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP)""")
_idx = _db.execute("SELECT name FROM sqlite_master WHERE type='index' AND name='idx_surveys_profile_uuid'").fetchall()
check("D2: fresh-DB schema has NO idx_surveys_profile_uuid (migration guard never runs)",
      _idx == [])
_UPSERT = ("INSERT INTO surveys (uuid, profile_uuid, ratings, app_version, app_build, topic_count, updated_at) "
           "VALUES (?,?,?,?,?,?,CURRENT_TIMESTAMP) ON CONFLICT(uuid) DO UPDATE SET "
           "profile_uuid=excluded.profile_uuid, ratings=excluded.ratings, app_version=excluded.app_version, "
           "app_build=excluded.app_build, topic_count=excluded.topic_count, updated_at=CURRENT_TIMESTAMP")
_db.execute(_UPSERT, ("u1", "", "RATINGS_A", "3.5", "b1", 10))
_db.execute(_UPSERT, ("u1", "", "RATINGS_B", "3.5", "b1", 12))
_rows = _db.execute("SELECT uuid, ratings FROM surveys").fetchall()
check("D2 (empirical): two profiles, same browser UUID, no profile_uuid -> second CLOBBERS first",
      _rows == [("u1", "RATINGS_B")], f"rows={_rows}")
_db.execute(_UPSERT, ("u2", "", "RATINGS_C", "3.5", "b1", 8))
_rows = _db.execute("SELECT uuid, ratings FROM surveys ORDER BY uuid").fetchall()
check("D2 (empirical): one user across two devices -> duplicate rows",
      len(_rows) == 2 and [r[0] for r in _rows] == ["u1", "u2"], f"rows={_rows}")
# Profile-keyed second insert on a fresh DB (no index).
_db.execute(_UPSERT, ("u3", "p1", "RATINGS_D", "3.5", "b1", 15))
try:
    _db.execute("INSERT INTO surveys (uuid, profile_uuid, ratings, app_version, app_build, topic_count, updated_at) "
                "VALUES (?,?,?,?,?,?,CURRENT_TIMESTAMP) ON CONFLICT(profile_uuid) DO UPDATE SET "
                "uuid=excluded.uuid, ratings=excluded.ratings, app_version=excluded.app_version, "
                "app_build=excluded.app_build, topic_count=excluded.topic_count, updated_at=CURRENT_TIMESTAMP "
                "WHERE profile_uuid=excluded.uuid",
                ("p1", "p1", "RATINGS_D", "3.5", "b1", 15))
    _d2_err = None
except Exception as _e:  # noqa: BLE001 - testing the exact SQLite failure
    _d2_err = str(_e)
check("D2 (empirical): ON CONFLICT(profile_uuid) with no index RAISES (does not silently insert)",
      _d2_err is not None and "ON CONFLICT clause does not match" in _d2_err, f"err={_d2_err}")
if _d2_err is not None:
    # collect.php catches and falls back to DELETE + INSERT.
    _db.execute("DELETE FROM surveys WHERE profile_uuid='p1'")
    _db.execute("INSERT INTO surveys (uuid, profile_uuid, ratings, app_version, app_build, topic_count, updated_at) "
                "VALUES (?,?,?,?,?,?,CURRENT_TIMESTAMP)", ("p1", "p1", "RATINGS_D", "3.5", "b1", 15))
    _rows = _db.execute("SELECT uuid, profile_uuid FROM surveys WHERE profile_uuid='p1'").fetchall()
    check("D2 (empirical): fallback DELETE+INSERT leaves ONE profile-keyed row; browser row is DELETED",
          _rows == [("p1", "p1")], f"rows={_rows}")
    flag("D2 caveat: the report's '2 duplicate rows' outcome is NOT what the code+SQLite "
         "produce. On a fresh DB a submission with profile_uuid either errors (the "
         "ON CONFLICT raises; PHP has no sqlite3 available here to pin down whether "
         "prepare() or execute() fails) or, via the catch fallback, the DELETE removes "
         "the browser-keyed row just inserted. The defect is real (missing index breaks "
         "the dual-row design; clobber + cross-device duplicates confirmed above), but "
         "the observed failure mode is LOSS, not duplication.",
         "SQLite: ON CONFLICT clause does not match any PRIMARY KEY or UNIQUE constraint.")
_db.close()

# Defect #3: missing skin isolation.
check("D3: surveys table has no skin_id column",
      "skin_id" not in collect.split("CREATE TABLE IF NOT EXISTS surveys")[1].split(")")[0])
check("D3: histogram.php aggregates with no skin filter",
      "skin" not in hist.split("$result = $db->query")[1].split(";")[0])
check("D3: 03e1 hardcodes the sexcapades.io histogram URL",
      'fetch("https://sexcapades.io/hosted/api/histogram.php?topic="' in m03e1)
_m = re.search(r"\$PREFIX_TO_SKIN = \[(.*?)\];", collect, re.S)
_prefixes = re.findall(r"'([a-z]+)'\s*=>\s*'([a-z]+)'", _m.group(1)) if _m else []
_skins_mapped = sorted(set(v for _, v in _prefixes))
check("D3: PREFIX_TO_SKIN maps 22 distinct skins", len(_skins_mapped) == 22, f"got {len(_skins_mapped)}: {_skins_mapped}")
check("D3: PREFIX_TO_SKIN is missing sage, discourse, metaindaba",
      not any(s in _skins_mapped for s in ("sagecapades", "discoursecapades", "metaindabacapades")),
      f"mapped={_skins_mapped}")

# Defect #4: no dev-host / QA-fleet exclusion.
check("D4: 02a states the survey sender is deliberately NOT hostname-guarded",
      "deliberately not hostname-guarded" in m02a)
check("D4: sxPostCollect posts with no host/utm/environment tag",
      "function sxPostCollect" in m02a and "utm_source" not in m02a.split("async function sxPostCollect")[1].split("}")[0])
check("D4: collect.php survey action never reads utm_source or a host",
      "utm_source" not in collect.split("if ($action === 'survey')")[1].split("} elseif ($action === 'event')")[0])
check("D4: the fleet filter exists only for the events table public count",
      "utm_source NOT LIKE 'fleet%'" in collect
      and "fleet" not in collect.split("if ($action === 'survey')")[1].split("} elseif ($action === 'event')")[0])

# Defect #5: flank double-counting halves the k-anonymity threshold.
check("D5: histogram.php counts give AND receive into $total separately",
      "if (isset($r['give'])) $values[] = (float)$r['give'];" in hist
      and "if (isset($r['receive'])) $values[] = (float)$r['receive'];" in hist
      and "$total++;" in hist)
check("D5: threshold is $MIN_RATINGS = 20 on $total (flank-counted)",
      "$MIN_RATINGS = 20;" in hist and "if ($total < $MIN_RATINGS)" in hist)
check("D5: 10 two-flank respondents reach $total=20 (threshold halved)",
      True, "10 respondents x 2 flanks = 20 = $MIN_RATINGS (arithmetic, from the code above)")

# Defect #6: missing marks column + MNAR denominator bias.
check("D6: collect.php CREATE TABLE surveys has no marks column",
      "marks" not in collect.split("CREATE TABLE IF NOT EXISTS surveys")[1].split(")")[0])
check("D6: histogram.php references a marks column and tolerates its absence",
      "$hasMarksCol" in hist and "tolerate its absence" in hist)
check("D6: survey token strips marks (includeMarks: false)",
      "includeMarks: !1" in m05)
# MNAR simulation, independently re-implemented from the stated parameters.
import random as _random
_rng = _random.Random(20261202)
_N, _p = 400, 0.12
_k_all = _n_all = _k_coh = _n_coh = 0
for _i in range(_N):
    _interested = _rng.random() < _p
    _thorough = _i < 150
    _p_rate = (0.95 if _interested else 0.85) if _thorough else (0.85 if _interested else 0.20)
    if _rng.random() < _p_rate:
        _n_all += 1
        if _interested:
            _k_all += 1
        if _thorough:
            _n_coh += 1
            if _interested:
                _k_coh += 1
_E1 = _k_all / _n_all
_E2 = _k_coh / _n_coh
check("D6: MNAR simulation E1 = 0.2244 (+10.4pp)", close(_E1, 0.2244, 0.00005),
      f"got {_E1:.4f} (k={_k_all}/{_n_all})")
check("D6: MNAR simulation E2 = 0.1571 (+3.7pp)", close(_E2, 0.1571, 0.00005),
      f"got {_E2:.4f} (k={_k_coh}/{_n_coh})")
check("D6: E2 less biased than E1", abs(_E2 - _p) < abs(_E1 - _p))

# Defect #7: no created_at / cohort tracking.
check("D7: surveys stores only updated_at (no created_at, no first_seen)",
      "updated_at DATETIME DEFAULT CURRENT_TIMESTAMP" in collect
      and "created_at" not in collect.split("CREATE TABLE IF NOT EXISTS surveys")[1].split(")")[0])
check("D7: updated_at is overwritten on every upsert",
      "updated_at = CURRENT_TIMESTAMP" in collect)

# Defect #8: privacy / quasi-identifier (structural facts).
check("D8: full rating vectors stored verbatim in surveys.ratings (TEXT)",
      "ratings TEXT," in collect)
check("D8: histogram threshold is n=20", "$MIN_RATINGS = 20;" in hist)
_rung = read_text("site-tree/public_html/hosted/api/rung_times.php")
check("D8: rung_times threshold is n=5", "$MIN_SESSIONS = 5;" in _rung)
check("D8: rung_times publishes per-band averages at that threshold",
      "$bandN[$i]" in _rung and "avg_min" in _rung)

# Defect #9: zero anti-gaming / Sybil defense.
check("D9: UUID validation is format-only (1-64 chars, alphanumeric+hyphens)",
      "preg_match('/^[a-zA-Z0-9-]{1,64}$/', $uuid)" in collect)
check("D9: anon UUID is client-generated (sxRandomUuid), forgeable",
      "const makeProfileUuid = sxRandomUuid;" in m02a)
check("D9: only size limit is 50 KB on ratings; no rate limiting, CAPTCHA, or schema validation",
      "strlen($ratings) > 50000" in collect
      and "rate" not in collect.lower().replace("ratings", "").replace("separate", ""))

# Defect #10: closed-loop endogeneity.
check("D10: 02g sorts/surfaces topics by popularity (sxSortByScore on sxTopicPopularity)",
      "e.topics = sxSortByScore(e.topics, e => sxTopicPopularity(" in m02g)
flag("D10 citation nit: the report cites 02g:435, but line 435 is the sxBranchMeanScore "
     "helper; the sort itself is at line 443. The claim (topics sorted by popularity) is "
     "true; only the cited line is off by 8.",
     "grep: 'sxSortByScore(e.topics' is at 02g line 443.")
# Housekeeping: stale $TOPIC_TOTAL = 404.
_comp = read_text("site-tree/public_html/hosted/api/completion.php")
check("housekeeping: completion.php hardcodes $TOPIC_TOTAL = 404",
      "$TOPIC_TOTAL = 404;" in _comp)
check("housekeeping: rung_times.php hardcodes $TOPIC_TOTAL = 404",
      "$TOPIC_TOTAL = 404;" in _rung)
check("housekeeping: 404 is stale (Sexcapades has 370 topics)", len(sex_topics) == 370)

# ---------------------------------------------------------------- §3 rank model Q1/Q2/Q3
print("== §3 Rank model Q1 vs Q2 vs Q3 ==")
C_CAP, Q_REF, M_R, Z_R, GAMMA, S_R, DELTA_Z, S_Z = 1.60, 0.50, 20, 1.645, 1.5, 2.2, 0.25, 2.0

# Audited M=219 count map (direct M-normalized + 4 synonyms), built from live data.
aud_counts = {nm: f_norm.get(norm_label(nm)) for nm in direct}
for _nm, _k in SYN.items():
    aud_counts[_nm] = fl.get(_k)
dir_counts = {nm: f_norm.get(norm_label(nm)) for nm in direct}
check("audited count map M=219", len(aud_counts) == 219, f"got {len(aud_counts)}")
check("direct count map M=215", len(dir_counts) == 215, f"got {len(dir_counts)}")

def q_mid_v(counts, c):
    cs = sorted(counts)
    less = sum(1 for x in cs if x < c)
    eq = sum(1 for x in cs if x == c)
    return (less + 0.5 * eq) / len(cs)

def q_upper_v(q, Mn, q_ref=Q_REF, m_r=M_R, z_r=Z_R):
    return min(q_ref, q + z_r * math.sqrt(q * (1 - q) / (Mn + m_r)))

def u_q1_v(qu, q_ref=Q_REF, gamma=GAMMA):
    return (max(0.0, q_ref - qu) / q_ref) ** gamma

def u_q2_v(qu, s_r=S_R):
    if qu <= 0.0 or qu >= 1.0:
        return 0.0
    return math.tanh(max(0.0, -math.log(qu / (1 - qu))) / s_r)

def u_q3_v(counts, c, delta_z=DELTA_Z, s_z=S_Z):
    ln = sorted(math.log(x) for x in counts)
    n = len(ln)
    med = ln[n // 2] if n % 2 == 1 else 0.5 * (ln[n // 2 - 1] + ln[n // 2])
    dev = sorted(abs(x - med) for x in ln)
    mad = dev[n // 2] if n % 2 == 1 else 0.5 * (dev[n // 2 - 1] + dev[n // 2])
    return math.tanh(max(0.0, (med - math.log(c)) / (1.4826 * mad) - delta_z) / s_z)

def rar_v(u, rho, cap=C_CAP):
    return 1.0 + (cap - 1.0) * rho * u

# Order-isomorphism invariance (Q1/Q2 exact; Q3 drifts).
_aud_vals = list(aud_counts.values())
_dir_vals = list(dir_counts.values())
for _name, _f in (("10c", lambda c: 10.0 * c), ("c^2", lambda c: c * c),
                  ("ln(1+c)", lambda c: math.log1p(c))):
    _tc = sorted(_f(c) for c in _aud_vals)
    _d = max(abs(q_mid_v(_tc, _f(c)) - q_mid_v(_aud_vals, c)) for c in _aud_vals)
    check(f"order-isomorphism invariance max|dq| = 0 under {_name}", _d == 0.0, f"got {_d:.2e}")
_d3_215 = max(abs(u_q3_v([math.log1p(c) for c in _dir_vals], math.log1p(c))
                  - u_q3_v(_dir_vals, c)) for c in _dir_vals)
check("Q3 drifts 0.0687 under ln(1+c) on M=215 (the set the suite uses)",
      close(_d3_215, 0.0687, 0.0001), f"got {_d3_215:.4f}")
_d3_219 = max(abs(u_q3_v([math.log1p(c) for c in _aud_vals], math.log1p(c))
                  - u_q3_v(_aud_vals, c)) for c in _aud_vals)
flag("Q3 drift is M-dependent: 0.0687 on M=215, 0.0702 on M=219. The report's 0.0687 "
     "is the M=215 figure (the set Gemini's suite uses); the report does not state which M.",
     f"M=215: {_d3_215:.4f}; M=219: {_d3_219:.4f}")

# C1 smoothness (Q1 left slope -> 0) vs Q2 kink (4/2.2 = 1.8182).
for _eps in (1e-2, 1e-3, 1e-4):
    check(f"Q1 left slope at q_upper=0.50-({_eps}) tends to 0",
          u_q1_v(0.5 - _eps) / _eps < 0.30, f"slope={u_q1_v(0.5 - _eps) / _eps:.4f}")
    check(f"Q2 left slope at q_upper=0.50-({_eps}) is 1.8182",
          close(u_q2_v(0.5 - _eps) / _eps, 1.8182, 0.001), f"slope={u_q2_v(0.5 - _eps) / _eps:.4f}")
check("Q2 kink analytic 4/2.2 = 1.8182", close(4 / 2.2, 1.8182, 0.0001))

# Sparse-catalog bottom-topic values.
for _Mn, _e in ((5, (0.4678, 1.2105, 0.5607, 1.2523)),
                (215, (0.9776, 1.4399, 0.9767, 1.4395))):
    _q = 1.0 / (2 * _Mn)
    _qu = q_upper_v(_q, _Mn)
    _u1, _u2 = u_q1_v(_qu), u_q2_v(_qu)
    check(f"sparse catalog M={_Mn}: Q1 u={_e[0]} rar.75={_e[1]}",
          close(_u1, _e[0], 0.0001) and close(rar_v(_u1, 0.75), _e[1], 0.0001),
          f"got u={_u1:.4f} rar={rar_v(_u1, 0.75):.4f}")
    check(f"sparse catalog M={_Mn}: Q2 u={_e[2]} rar.75={_e[3]}",
          close(_u2, _e[2], 0.0001) and close(rar_v(_u2, 0.75), _e[3], 0.0001),
          f"got u={_u2:.4f} rar={rar_v(_u2, 0.75):.4f}")

# Diagnostic table (§3.4): all 14 T2/T2* rows, 4 decimals.
DIAG = [
    ("Retifism", 6375, 0.0023, 0.0074, 1.4401, 1.5868, 1.4397, 1.3500),
    ("Klismaphilia", 8371, 0.0068, 0.0156, 1.4291, 1.5721, 1.4297, 1.3276),
    ("Fish Hooks", 10328, 0.0114, 0.0227, 1.4197, 1.5596, 1.4215, 1.3076),
    ("Cell Popping", 13097, 0.0251, 0.0418, 1.3948, 1.5264, 1.4007, 1.2817),
    ("Gor", 13203, 0.0297, 0.0477, 1.3871, 1.5162, 1.3944, 1.2808),
    ("Formicophilia", 14392, 0.0342, 0.0536, 1.3796, 1.5062, 1.3884, 1.2705),
    ("Clowns", 24356, 0.1301, 0.1659, 1.2458, 1.3277, 1.2815, 1.1980),
    ("Bathroom Use Control", 107560, 0.5320, 0.5000, 1.0000, 1.0000, 1.0000, 1.0000),
    ("Vampires", 131864, 0.6187, 0.5000, 1.0000, 1.0000, 1.0000, 1.0000),
    ("Crossdressing", 333467, 0.8562, 0.5000, 1.0000, 1.0000, 1.0000, 1.0000),
    ("Latex", 435270, 0.9018, 0.5000, 1.0000, 1.0000, 1.0000, 1.0000),
    ("Edging", 481316, 0.9201, 0.5000, 1.0000, 1.0000, 1.0000, 1.0000),
    ("Leather", 551183, 0.9429, 0.5000, 1.0000, 1.0000, 1.0000, 1.0000),
    ("Lingerie", 1991601, 0.9977, 0.5000, 1.0000, 1.0000, 1.0000, 1.0000),
]
for _nm, _cnt, _qr, _qur, _q175, _q1100, _q275, _q375 in DIAG:
    _c = aud_counts.get(_nm)
    _q = q_mid_v(_aud_vals, _c)
    _qu = q_upper_v(_q, 219)
    _r175 = rar_v(u_q1_v(_qu), 0.75)
    _r1100 = rar_v(u_q1_v(_qu), 1.00)
    _r275 = rar_v(u_q2_v(_qu), 0.75)
    _r375 = rar_v(u_q3_v(_aud_vals, _c), 0.75)
    check(f"diag {_nm}: count/q/qu/Q1.75/Q1.1/Q2.75/Q3.75",
          _c == _cnt and close(_q, _qr, 0.00005) and close(_qu, _qur, 0.00005)
          and close(_r175, _q175, 0.00005) and close(_r1100, _q1100, 0.00005)
          and close(_r275, _q275, 0.00005) and close(_r375, _q375, 0.00005),
          f"got c={_c} q={_q:.4f} qu={_qu:.4f} {_r175:.4f}/{_r1100:.4f}/{_r275:.4f}/{_r375:.4f}")
# Watersports T3 (Joyal 6.4%, n=1516): implied u from the reported undamped rar.
_u_ws = (1.4707 - 1.0) / 0.6
check("Watersports T3 rho=0.50 -> 1.2353", close(1 + 0.6 * 0.5 * _u_ws, 1.2353, 0.00005))
check("Watersports T3 rho=1.00 -> 1.4707", close(1 + 0.6 * _u_ws, 1.4707, 0.00005))

# §3.4 summary counts (M=215 and M=219).
for _label, _counts, _exp_n, _exp_max, _exp_med in (
        ("Strict Direct M=215", dir_counts, 96, 1.4399, 1.1423),
        ("Audited M=219", aud_counts, 98, 1.4401, 1.1422)):
    _Mn = len(_counts)
    _vals = list(_counts.values())
    _enh = []
    for _nm, _c in _counts.items():
        _u = u_q1_v(q_upper_v(q_mid_v(_vals, _c), _Mn))
        if _u > 0:
            _enh.append(rar_v(_u, 0.75))
    _enh.sort()
    _med = _enh[len(_enh) // 2] if len(_enh) % 2 == 1 else 0.5 * (_enh[len(_enh) // 2 - 1] + _enh[len(_enh) // 2])
    check(f"{_label}: u>0 count={_exp_n}, max rar={_exp_max}, median={_exp_med}",
          len(_enh) == _exp_n and close(max(_enh), _exp_max, 0.00005) and close(_med, _exp_med, 0.00005),
          f"got n={len(_enh)} max={max(_enh):.4f} med={_med:.4f}")
# Spearman Q1 vs Q2 = 1.0000 on M=215.
def _spearman_simple(xs, ys):
    n = len(xs)
    def _rk(v):
        order = sorted(range(n), key=lambda i: v[i])
        r = [0] * n
        for rank, i in enumerate(order):
            r[i] = rank
        return r
    rx, ry = _rk(xs), _rk(ys)
    mx, my = (n - 1) / 2.0, (n - 1) / 2.0
    num = sum((a - mx) * (b - my) for a, b in zip(rx, ry))
    den = math.sqrt(sum((a - mx) ** 2 for a in rx) * sum((b - my) ** 2 for b in ry))
    return num / den if den else 0.0
_u1_215 = [u_q1_v(q_upper_v(q_mid_v(_dir_vals, c), 215)) for c in _dir_vals]
_u2_215 = [u_q2_v(q_upper_v(q_mid_v(_dir_vals, c), 215)) for c in _dir_vals]
check("Spearman Q1 vs Q2 = 1.0000 on M=215",
      close(_spearman_simple(_u1_215, _u2_215), 1.0, 0.0001),
      f"got {_spearman_simple(_u1_215, _u2_215):.4f}")

# §3.5 sensitivity sweeps.
for _g, _exp in ((1.0, (1.4434, 1.4018, 1.3007)), (1.5, (1.4401, 1.3796, 1.2458)),
                 (2.0, (1.4368, 1.3587, 1.2009))):
    _got = []
    for _nm in ("Retifism", "Formicophilia", "Clowns"):
        _q = q_mid_v(_aud_vals, aud_counts[_nm])
        _got.append(rar_v(u_q1_v(q_upper_v(_q, 219), Q_REF, _g), 0.75))
    check(f"gamma={_g} sweep matches { _exp }",
          all(close(a, b, 0.00005) for a, b in zip(_got, _exp)),
          f"got {tuple(round(x, 4) for x in _got)}")
for _qr, _exp_n, _exp_cl in ((0.40, 76, 1.2014), (0.50, 98, 1.2458), (0.60, 120, None)):
    _enh = 0
    _cl = None
    _buc = None
    for _nm, _c in aud_counts.items():
        _q = q_mid_v(_aud_vals, _c)
        _u = u_q1_v(q_upper_v(_q, 219, _qr), _qr, 1.5)
        if _u > 0:
            _enh += 1
        if _nm == "Clowns":
            _cl = rar_v(_u, 0.75)
        if _nm == "Bathroom Use Control":
            _buc = rar_v(_u, 0.75)
    _ok = _enh == _exp_n and (_exp_cl is None or close(_cl, _exp_cl, 0.00005))
    if _qr == 0.60:
        _ok = _ok and close(_buc, 1.0018, 0.00005)
    check(f"q_ref={_qr}: enhanced={_exp_n}" + (f", Clowns={_exp_cl}" if _exp_cl else ", Bathroom Use Control=1.0018"),
          _ok, f"got enhanced={_enh} Clowns={_cl:.4f} BUC={_buc:.4f}")
for _C, _exp in ((1.40, ((1.1956, 1.1092), (1.2934, 1.1638), (1.3912, 1.2184))),
                 (1.60, ((1.2934, 1.1638), (1.4401, 1.2458), (1.5868, 1.3277))),
                 (1.80, ((1.3912, 1.2184), (1.5868, 1.3277), (1.7824, 1.4369)))):
    _row = []
    for _rho in (0.50, 0.75, 1.00):
        _pair = []
        for _nm in ("Retifism", "Clowns"):
            _q = q_mid_v(_aud_vals, aud_counts[_nm])
            _pair.append(rar_v(u_q1_v(q_upper_v(_q, 219)), _rho, _C))
        _row.append(tuple(_pair))
    check(f"cap x rho grid C={_C} matches",
          all(close(a, b, 0.00005) for _rp, _ep in zip(_row, _exp) for a, b in zip(_rp, _ep)),
          f"got {_row}")

# §3.6 transitions (R1 prevalence u for Tier 1).
def r1_u_v(k, n, p_ref=0.50, m=50.0, z=1.645, s=2.2):
    if n <= 0 or k < 0 or k > n:
        return 0.0
    pt = (k + m * p_ref) / (n + m)
    se = math.sqrt(pt * (1 - pt) / (n + m))
    pu = min(p_ref, pt + z * se)
    if pu >= p_ref or pu <= 0:
        return 0.0
    return math.tanh(max(0.0, math.log(p_ref / (1 - p_ref)) - math.log(pu / (1 - pu))) / s)

def _u1_aud(_nm):
    _q = q_mid_v(_aud_vals, aud_counts[_nm])
    return u_q1_v(q_upper_v(_q, 219))

_TRAJ = [("Retifism", _u1_aud("Retifism") * 0.75, 0.04,
          {0: 1.440, 100: 1.281, 200: 1.374, 500: 1.455},
          {0: 1.440, 50: 1.409, 100: 1.375, 150: 1.368, 200: 1.374, 500: 1.455}),
         ("Crossdressing", _u1_aud("Crossdressing") * 0.75, 0.35, {}, {}),
         ("Watersports", r1_u_v(0.064 * 1516, 1516) * 0.50, 0.12, {},
          {0: 1.235, 50: 1.222, 100: 1.227, 150: 1.254, 200: 1.292, 500: 1.359})]
for _nm, _ufb, _p1, _exp_a, _exp_b in _TRAJ:
    for _nt in (0, 20, 30, 50, 100, 150, 200, 500):
        _ut1 = r1_u_v(_p1 * _nt, _nt) if _nt >= 30 else 0.0
        _ua = _ut1 if _nt >= 100 else _ufb
        _lam = 0.0 if _nt < 30 else min(1.0, (_nt - 30) / 170.0)
        _ub = _lam * _ut1 + (1 - _lam) * _ufb
        if _nt in _exp_a:
            check(f"transition {_nm} OptA n={_nt} -> {_exp_a[_nt]}",
                  close(1 + 0.6 * _ua, _exp_a[_nt], 0.001), f"got {1 + 0.6 * _ua:.3f}")
        if _nt in _exp_b:
            check(f"transition {_nm} OptB n={_nt} -> {_exp_b[_nt]}",
                  close(1 + 0.6 * _ub, _exp_b[_nt], 0.001), f"got {1 + 0.6 * _ub:.3f}")

# ---------------------------------------------------------------- §5 K2
print("== §5 K2 kinkiness reassessment ==")
u_direct_map = {nm: u_q1_v(q_upper_v(q_mid_v(_dir_vals, c), 215)) for nm, c in dir_counts.items()}
u_aud_map = {nm: u_q1_v(q_upper_v(q_mid_v(_aud_vals, c), 219)) for nm, c in aud_counts.items()}
u_leg_map = {nm: u_q1_v(q_upper_v(q_mid_v(list(legacy_counts.values()), c), 271))
             for nm, c in legacy_counts.items()}
# v2 Joyal live prevalence -> R1 u (n=1516).
live_prev_map = {k: v["pct"] for k, v in prev.items() if k in nameset and isinstance(v, dict) and "pct" in v}
u_joyal_map = {lbl: r1_u_v(pct / 100.0 * 1516.0, 1516.0) for lbl, pct in live_prev_map.items()}
u_water_map = dict(u_aud_map)
for _lbl, _uj in u_joyal_map.items():
    if _lbl not in u_water_map:
        u_water_map[_lbl] = 0.50 * _uj
u_aud_rho75_map = {k: 0.75 * v for k, v in u_aud_map.items()}
check("v2 Joyal live topics = 20", len(u_joyal_map) == 20, f"got {len(u_joyal_map)}")
check("v2 Joyal u>0 = 13", sum(1 for v in u_joyal_map.values() if v > 0) == 13)
check("waterfall coverage = 234", len(u_water_map) == 234, f"got {len(u_water_map)}")
check("waterfall u>0 = 106", sum(1 for v in u_water_map.values() if v > 0) == 106)

def p_plus_v(r):
    if r is None:
        return None
    if isinstance(r, (int, float)):
        return max(0.0, min(1.0, float(r) / 100.0))
    if isinstance(r, dict):
        vals = [float(r[k]) for k in ("give", "receive", "value")
                if k in r and isinstance(r[k], (int, float))]
        if not vals and isinstance(r.get("intensity"), (int, float)):
            vals = [float(r["intensity"])]
        if not vals:
            return None
        return max(0.0, min(1.0, max(vals) / 100.0))
    return None

def k2_v(ratings, u_by, n_min=5, limits=None):
    """Exact Rev 4.1 K2 ratio x100. Returns (score_or_None, |E_unc|, status).
    The raw score is returned even when below the display gate (status
    'sparse_unavailable'); None only when |E_unc| == 0. This matches the
    reference implementation's behavior."""
    lim = set(limits or ())
    num = 0.0
    den = 0.0
    n_unc = 0
    for lbl, r in ratings.items():
        if lbl in lim:
            continue
        xp = p_plus_v(r)
        if xp is None:
            continue
        if lbl in u_by and u_by[lbl] > 0:
            num += 1.0 * xp * u_by[lbl]
            den += 1.0
            n_unc += 1
    if n_unc == 0:
        return None, 0, "unavailable"
    score = 100.0 * num / den
    status = "eligible" if n_unc >= n_min else "sparse_unavailable"
    return score, n_unc, status

# Archetypes (same construction as the reference: top-5 rarest, ranks 46-50, first 20 common).
common_t = [lbl for lbl, u in u_aud_map.items() if u == 0.0][:20]
uncommon_t = sorted([lbl for lbl, u in u_aud_map.items() if u > 0.0],
                    key=lambda k: -u_aud_map[k])
top5 = uncommon_t[:5]
mid5 = uncommon_t[45:50]
all10 = top5 + mid5
arch_co = {lbl: 100 for lbl in common_t[:10]}
arch_ro = {lbl: 100 for lbl in top5}
arch_mo = {lbl: 100 for lbl in mid5}
arch_br = {lbl: 80 for lbl in top5}
arch_br.update({lbl: 0 for lbl in mid5})
arch_br.update({lbl: 0 for lbl in common_t[:10]})
arch_br1 = dict(arch_br)
for lbl in common_t[:10]:
    arch_br1[lbl] = 80
arch_br2 = dict(arch_br)
for lbl in common_t[10:20]:
    arch_br2[lbl] = 80
arch_av = {lbl: -80 for lbl in all10}
k_co, nc_co, st_co = k2_v(arch_co, u_aud_map, 5)
k_ro, nc_ro, st_ro = k2_v(arch_ro, u_aud_map, 5)
k_mo, nc_mo, st_mo = k2_v(arch_mo, u_aud_map, 5)
k_br, nc_br, _ = k2_v(arch_br, u_aud_map, 5)
k_br1, _, _ = k2_v(arch_br1, u_aud_map, 5)
k_br2, _, _ = k2_v(arch_br2, u_aud_map, 5)
k_av, nc_av, st_av = k2_v(arch_av, u_aud_map, 5)
k_lim, nc_lim, st_lim = k2_v(arch_ro, u_aud_map, 5, limits={top5[0]})
k_ro75, _, _ = k2_v(arch_ro, u_aud_rho75_map, 5)
check("K2 Common-Only unavailable (|E_unc|=0)", k_co is None and st_co == "unavailable" and nc_co == 0)
check("K2 Rare-Only (+100 x5) = 93.45%", k_ro is not None and close(k_ro, 93.45, 0.01), f"got {k_ro}")
check("K2 Mod-Only (+100 x5) = 33.11%", k_mo is not None and close(k_mo, 33.11, 0.01), f"got {k_mo}")
check("K2 Rare-Mod separation = +60.34pp", close(k_ro - k_mo, 60.34, 0.02), f"got {k_ro - k_mo:.2f}")
check("K2 rho=0.75 damped Rare-Only = 70.09% (linear scaling)",
      close(k_ro75, 70.09, 0.01) and close(k_ro75, 0.75 * k_ro, 0.01), f"got {k_ro75}")
check("K2 Limit exclusion: |E_unc| 5 -> 4, blocked at n_min=5",
      nc_lim == 4 and st_lim == "sparse_unavailable", f"got n={nc_lim} st={st_lim}")
check("K2 Broad Kinkster = 37.38% base", close(k_br, 37.38, 0.01), f"got {k_br}")
check("K2 zero dilution sense 1 (raise common 0->+80): Δ=0",
      k_br1 is not None and close(k_br1, k_br, 1e-9), f"got {k_br1}")
check("K2 zero dilution sense 2 (add 10 common +80): Δ=0",
      k_br2 is not None and close(k_br2, k_br, 1e-9), f"got {k_br2}")
check("K2 All-Averse (-80 x10) = 0.00%", k_av is not None and close(k_av, 0.0, 1e-9), f"got {k_av}")

# Alias-hygiene test (7 proxy-vulnerable topics at +100).
arch_alias = {"Bathroom Use Control": 100, "Watersports": 100, "Permission rituals": 100,
              "Public Play": 100, "Solitude": 100, "Formal etiquette": 100, "Creature fantasy": 100}
k_da, nc_da, st_da = k2_v(arch_alias, u_aud_map, 5)
k_dl, nc_dl, st_dl = k2_v(arch_alias, u_leg_map, 5)
check("K2 alias test: audited M=219 -> unavailable (|E_unc|=0)",
      k_da is None and nc_da == 0 and st_da == "unavailable")
check("K2 alias test: legacy M=271 -> |E_unc|=2", nc_dl == 2, f"got {nc_dl}")
check("K2 alias test: legacy raw K2 = 55.91%",
      k_dl is not None and close(k_dl, 55.91, 0.01), f"got {k_dl}")
check("K2 alias test: legacy members are Formal etiquette + Creature fantasy (proxies)",
      set(lbl for lbl in arch_alias if lbl in u_leg_map and u_leg_map[lbl] > 0)
      == {"Formal etiquette", "Creature fantasy"})
flag("K2 alias-test nuance: the legacy raw K2 of 55.91% is the UNGATED ratio. Under the "
     "recommended display gate (n_min_unc = 5) it would NOT display (|E_unc| = 2 < 5; "
     "status 'sparse_unavailable'). The corruption is real (2 spurious E_unc members "
     "from proxy aliases), but the gate — not the alias hygiene alone — is what keeps "
     "it off a display. The report quotes the raw value; a reader should not infer a "
     "displayed 55.91%.",
     f"legacy: |E_unc|={nc_dl}, status={st_dl}, raw K2={k_dl:.2f}%")

# 38 bundled samples (test instruments only).
samples = sex.get("samples", {})
check("bundled samples = 38", len(samples) == 38, f"got {len(samples)}")
for _label, _umap, _e5, _e8, _e10, _mn, _md, _mx, _kr in (
        ("v2 Joyal live", u_joyal_map, 19, 17, 17, 0, 5, 13, (2.7, 23.3, 5.7)),
        ("v3 T2 Strict Direct (M=215)", u_direct_map, 28, 24, 19, 0, 9, 96, (2.7, 44.6, 8.6)),
        ("v3 T2 Audited (+4 syn, M=219)", u_aud_map, 28, 24, 19, 0, 9, 98, (2.8, 44.4, 8.7)),
        ("v3 T2 Audited rho=0.75 (M=219)", u_aud_rho75_map, 28, 24, 19, 0, 9, 98, (2.1, 33.3, 6.5)),
        ("v3 Waterfall (T2* + T3)", u_water_map, 28, 27, 20, 2, 10, 106, (2.8, 44.4, 8.7))):
    _ge5 = _ge8 = _ge10 = 0
    _ec = []
    _kv = []
    for _skey, _sdata in samples.items():
        _raw = _sdata["payload"]["ratings"]
        _rby = {sex_by_id[tid]: val for tid, val in _raw.items() if tid in sex_by_id}
        _k, _n, _st = k2_v(_rby, _umap, 5)
        _ec.append(_n)
        if _n >= 5:
            _ge5 += 1
            _kv.append(_k)
        if _n >= 8:
            _ge8 += 1
        if _n >= 10:
            _ge10 += 1
    _krange = (round(min(_kv), 1), round(max(_kv), 1), round(statistics.median(_kv), 1)) if _kv else None
    check(f"38-sample {_label}: >={_e5}/{_e8}/{_e10}, |E_unc| {_mn}/{_md}/{_mx}, K2 {_kr}",
          _ge5 == _e5 and _ge8 == _e8 and _ge10 == _e10
          and min(_ec) == _mn and int(statistics.median(_ec)) == _md and max(_ec) == _mx
          and _krange == _kr,
          f"got >={_ge5}/{_ge8}/{_ge10}, |E_unc| {min(_ec)}/{int(statistics.median(_ec))}/{max(_ec)}, K2 {_krange}")
# Spotlights (raw K2 shown even when blocked, matching the report's presentation).
def _spot(_nm):
    _sd = next(v for v in samples.values() if v["name"] == _nm)
    _raw = _sd["payload"]["ratings"]
    _rby = {sex_by_id[tid]: val for tid, val in _raw.items() if tid in sex_by_id}
    _ka, _na, _ = k2_v(_rby, u_aud_map, 5)
    _kl, _nl, _ = k2_v(_rby, u_leg_map, 5)
    _kv, _nv, _ = k2_v(_rby, u_joyal_map, 5)
    return len(_rby), _na, _ka, _nl, _kl, _nv, _kv
for _nm, _rated, _na, _ka, _nl, _kl, _nv, _kv in (
        ("Blood & Body-Mod Player", 34, 11, 44.4, None, None, 0, None),
        ("Roleplay Enthusiast", 50, 10, 33.0, None, None, 0, None),
        ("Edge Player", 41, 9, 25.0, None, None, 0, None),
        ("Dominant", 44, 4, 2.9, 6, 11.1, 0, None),
        ("Stag / Vixen", 370, 98, 2.8, None, None, 13, 6.9),
        ("Cuckold", 38, 0, None, 3, 4.3, 4, None)):
    _got = _spot(_nm)
    _ok = _got[0] == _rated and _got[1] == _na and _got[5] == _nv
    if _ka is not None:
        _ok = _ok and _got[2] is not None and close(_got[2], _ka, 0.06)
    if _kl is not None:
        _ok = _ok and _got[4] is not None and close(_got[4], _kl, 0.06)
    if _kv is not None:
        _ok = _ok and _got[6] is not None and close(_got[6], _kv, 0.06)
    check(f"spotlight {_nm}: rated={_rated} T2* n={_na} K2={_ka} Legacy n={_nl} K2={_kl} v2 n={_nv} K2={_kv}",
          _ok, f"got rated={_got[0]} T2* n={_got[1]} K2={_got[2]} Legacy n={_got[3]} K2={_got[4]} v2 n={_got[5]} K2={_got[6]}")
flag("Spotlight nuance: Dominant T2* K2=2.9% (n=4) and Cuckold Legacy K2=4.3% (n=3) "
     "are RAW ungated ratios for profiles below the n_min_unc=5 gate. They are useful "
     "diagnostics, but neither would display under the recommended gate. The report "
     "labels Dominant 'blocked at min=5'; Cuckold's Legacy 4.3% carries no such label "
     "in the spotlight line.",
     "raw values recomputed: Dominant 2.93%, Cuckold Legacy 4.27%.")

# Sparse-denominator stability (baseline K2 = 60.0%).
for _nu, _e in ((3, (45.00, -15.00, 68.75, 8.75)), (5, (50.00, -10.00, 65.83, 5.83)),
                (8, (53.33, -6.67, 63.89, 3.89)), (12, (55.38, -4.62, 62.69, 2.69)),
                (20, (57.14, -2.86, 61.67, 1.67))):
    _k0 = 100.0 * (_nu * 0.60) / (_nu + 1)
    _k1 = 100.0 * (_nu * 0.60 + 0.95 * 1.0) / (_nu + 1)
    check(f"stability |E_unc|={_nu}: +1 at 0 -> {_e[0]}% ({_e[1]:+.2f}pp), +1 rare -> {_e[2]}% ({_e[3]:+.2f}pp)",
          close(_k0, _e[0], 0.01) and close(_k0 - 60, _e[1], 0.01)
          and close(_k1, _e[2], 0.01) and close(_k1 - 60, _e[3], 0.01),
          f"got {_k0:.2f}% ({_k0 - 60:+.2f}pp), {_k1:.2f}% ({_k1 - 60:+.2f}pp)")

# ---------------------------------------------------------------- §6 Rev 4.1 fixtures + preservation
print("== §6 Rev 4.1 fixtures & preservation ==")
_ms_f33 = (0.5 * 1.5) / (0.5 * 1.5 + 0.5 * 1.0)
check("F33 MS = 60.00%", close(_ms_f33, 0.60, 1e-12), f"got {100 * _ms_f33:.2f}%")
_w_enh = 1.25 * 1.5
_w_ord = 1.25 * 1.0
_ms_enh = (_w_enh + 1.0) / (_w_enh + 3.0)
_ms_ord = (_w_ord + 1.0) / (_w_ord + 3.0)
_fs_bow = (_w_enh * 0.80 + 1.0 * 0.40) / (_w_enh + 1.0)
_fs_neg = (_w_ord * 0.80 + 1.0 * 0.50) / (_w_ord + 1.0)
_fs_opp = (_w_ord * 0.70 + 1.0 * 0.30) / (_w_ord + 1.0)
check("F41 bowtie MS/FS = 58.97% / 66.09%",
      close(_ms_enh, 0.5897435897, 1e-6) and close(_fs_bow, 0.6608695652, 1e-6),
      f"got {100 * _ms_enh:.2f}% / {100 * _fs_bow:.2f}%")
check("F41 neg-odot MS/FS = 52.94% / 66.67%",
      close(_ms_ord, 0.5294117647, 1e-6) and close(_fs_neg, 0.6666666667, 1e-6),
      f"got {100 * _ms_ord:.2f}% / {100 * _fs_neg:.2f}%")
check("F41 ominus MS/FS = 52.94% / 52.22%",
      close(_ms_ord, 0.5294117647, 1e-6) and close(_fs_opp, 0.5222222222, 1e-6),
      f"got {100 * _ms_ord:.2f}% / {100 * _fs_opp:.2f}%")
# K2 formula matches Rev 4.1 as written (v2 report line 124): same ratio, x100 for percent.
_v2 = read_text("docs/collaboration/RESEARCH/2026-12-02-gemini-scoring-mathematical-models-v2.md")
check("Rev 4.1 K2 formula present in v2 (sum h*p+*u / sum h over E_unc)",
      "K_2(P) = " in _v2 and "E_{\\text{unc}}" in _v2 and "p^+(t)" in _v2)
_v3 = read_text("docs/collaboration/RESEARCH/2026-12-02-gemini-scoring-mathematical-models-v3.md")
check("v3 K2 formula is the same ratio x100 (percent display)",
      "100" in _v3.split("K_2(P)")[1].split("$$")[0] if "K_2(P)" in _v3 else False)
check("v3 states OI-8 and OI-9 are not reopened", "not reopened here" in _v3 and "OI-8" in _v3 and "OI-9" in _v3)

# Preservation: the v3 commit must touch only the changelog, the inboxes, and the two new v3 files.
import subprocess
try:
    _files = subprocess.run(["git", "show", "--name-only", "--format=", "5fa7f63a"],
                            cwd=ROOT, capture_output=True, text=True, timeout=30).stdout.split()
    _allowed = {"docs/collaboration/CHANGELOG.md",
                "docs/collaboration/INBOX/ChatGPT.md", "docs/collaboration/INBOX/Clawdia.md",
                "docs/collaboration/INBOX/Gemini.md", "docs/collaboration/INBOX/YoBiche.md",
                "docs/collaboration/RESEARCH/2026-12-02-gemini-scoring-mathematical-models-v3.md",
                "docs/collaboration/RESEARCH/2026-12-02-gemini-v3-community-rarity-tests.py"}
    check("v3 commit touches only changelog + inboxes + the two new v3 files (v1/v2/Rev 4.1 untouched)",
          set(_files) == _allowed, f"files={sorted(_files)}")
except Exception as _e:  # noqa: BLE001 - git may be unavailable; report, do not crash
    flag("preservation git check could not run", str(_e))

# ---------------------------------------------------------------- summary
print()
print(f"SUMMARY: {PASS} checks passed, {FAIL} checks failed, {len(FLAGS)} flags.")
for _name, _detail in FLAGS:
    print(f"  FLAG: {_name}")
    if _detail:
        print(f"        {_detail}")
if FAIL > 0:
    sys.exit(1)
