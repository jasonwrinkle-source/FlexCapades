#!/usr/bin/env python3
"""Build the server-side meaning-search index (Jason, 2026-12-27).

Every topic on every map is embedded once, server-side: a sparse
TF-IDF vector over the words the topic itself carries (name, its
question, pole labels and pole text, hovertip issue, category, map
description and big questions), plus concept tokens from a small
synonym map so near-words meet (unavailable/distant/withdrawn).
The query is embedded the same way in meaning-search.php and scored
by cosine. No live LLM call, nothing shipped to the phone but the
nearest topics. Keyword search in the header stays the instant
fallback; this index only answers when scope expands to all maps.

Honest limit: this is a lexical-semantic vector, not a neural
embedding model -- there is no embedding service or key on the
server. The index format (topic -> vector) is the seam: a neural
embedder can replace the vectors later without changing the API.
"""
import json, math, re, glob, collections, os

ROOT = os.path.join(os.path.dirname(__file__), "..")
STOP = set("the a an and or of to in is are was were be been being what who whom whose which when where why how do does did can could should would will shall may might must i you he she it we they me him her us them my your his its our their mine yours this that these those am as at by for with about into through after over between out against during without before under around among per via than then so such no not only own same too very just also more most other some any each few both all".split())

CONCEPTS = {
    "c_unavailable": "unavailable distant withdrawn avoidant unreachable absent cold aloof",
    "c_attachment": "attachment closeness intimacy bonding bond attached cling",
    "c_grief": "grief loss mourning bereavement widow widowed",
    "c_death": "death dying mortality dead mortal",
    "c_money": "money pay wages income salary wealth debt rent price cost",
    "c_work": "work job career labor labour vocation occupation employer",
    "c_god": "god divine sacred spiritual deity prayer worship scripture",
    "c_mind": "mind consciousness self awareness aware sentient cognition",
    "c_freedom": "freedom liberty autonomy free independent independence",
    "c_power": "power control authority dominance hierarchy command obedience",
    "c_trust": "trust betrayal honesty honest lying lie deceit",
    "c_body": "body health pain aging illness sick rest sleep",
    "c_home": "home place belonging exile rooted homeland dwelling",
    "c_friend": "friend friendship friends loyalty loyal companion",
    "c_family": "family kin parent parents child children mother father sibling",
    "c_time": "time deadline patience hurry tempo schedule waiting",
    "c_rules": "rules rule law promise obligation duty binding contract",
    "c_play": "play game games fun playful competition compete",
    "c_language": "language words meaning speech tongue grammar dialect",
    "c_life": "life alive living evolution species organism nature",
    "c_fear": "fear anxiety dread afraid scared worry",
    "c_love": "love desire longing beloved romance romantic",
    "c_fair": "fair fairness justice unjust equity equal equality",
    "c_truth": "truth true false belief evidence proof knowledge",
    "c_change": "change changing growth transform becoming drift",
    "c_care": "care caring nurture support help helping tend",
    "c_sex": "sex sexual erotic desire arousal kink",
}

def stem(w):
    for suf in ("ingly", "edly", "ing", "edly", "ed", "es", "s"):
        if len(w) > len(suf) + 3 and w.endswith(suf):
            return w[: -len(suf)]
    return w

def tokens(text):
    return [stem(w) for w in re.findall(r"[a-z][a-z'-]+", (text or "").lower())
            if w not in STOP and len(w) > 2]

# Catalog: name/prefix/desc/questions parsed from skin-catalog.js
cat = open(os.path.join(ROOT, "app/js/skin-catalog.js")).read()
skins = {}
for m in re.finditer(r'(\w+capades): \{ id: "(\w+)", prefix: "([\w-]+)", name: "([^"]+)", desc: "([^"]+)"', cat):
    skins[m.group(2)] = {"prefix": m.group(3), "name": m.group(4), "desc": m.group(5)}
questions = {}
qm = re.search(r"var SKIN_QUESTIONS = \{(.*?)\n  \};", cat, re.S)
if qm:
    for m in re.finditer(r'(\w+capades): \[([^\]]+)\]', qm.group(1)):
        questions[m.group(1)] = re.findall(r'"([^"]+)"', m.group(2))

syn = {}
for concept, words in CONCEPTS.items():
    for w in words.split():
        syn[stem(w)] = concept

docs = []
for path in sorted(glob.glob(os.path.join(ROOT, "app/data/skins/*.json"))):
    d = json.load(open(path))
    skin = d["skin"]
    meta = skins.get(skin, {"prefix": skin.replace("capades", ""), "name": d.get("name", skin), "desc": ""})
    map_text = meta["desc"] + " " + " ".join(questions.get(skin, []))
    def walk(node, catname=""):
        if isinstance(node, dict):
            name = node.get("name") or catname
            for key in ("topics", "parentTopics"):
                for t in node.get(key) or []:
                    if not isinstance(t, dict) or not t.get("name"):
                        continue
                    poles = t.get("poles") or []
                    tip = t.get("hovertip") or {}
                    if isinstance(tip, str): tip = {"issue": tip}
                    weighted = []
                    weighted += tokens(t["name"]) * 3
                    weighted += tokens(t.get("question", "")) * 3
                    weighted += tokens(catname) * 2
                    for p in poles:
                        if isinstance(p, dict):
                            weighted += tokens(p.get("label", "")) * 2
                    weighted += tokens(tip.get("issue", "")) * 2
                    for p in tip.get("poles") or []:
                        if isinstance(p, dict):
                            weighted += tokens(p.get("text", ""))
                    weighted += tokens(t.get("give_label", "") + " " + t.get("receive_label", "")) * 2
                    weighted += tokens(map_text)
                    docs.append({
                        "skin": skin, "map": meta["name"],
                        "address": meta["prefix"] + ".capades.io",
                        "id": t.get("id", ""), "label": t["name"],
                        "question": t.get("question", ""), "cat": catname,
                        "adult": skin == "sexcapades",
                        "_tokens": weighted,
                    })
            for v in node.values():
                walk(v, name if node.get("categories") is None else catname)
        elif isinstance(node, list):
            for v in node:
                walk(v, catname)
    for c in d.get("categories") or []:
        walk(c, c.get("name", ""))

df = collections.Counter()
for doc in docs:
    for w in set(doc["_tokens"]):
        df[w] += 1
N = len(docs)
idf = {w: round(math.log(1 + N / (1 + c)), 3) for w, c in df.items() if c >= 2}

for doc in docs:
    tf = collections.Counter(doc.pop("_tokens"))
    vec = {}
    for w, c in tf.items():
        if w in idf:
            vec[w] = (1 + math.log(c)) * idf[w]
        concept = syn.get(w)
        if concept and concept not in ("c_people", "c_pattern"):
            vec[concept] = max(vec.get(concept, 0), 12.0 if c >= 2 else 6.0)
    ranked = sorted(vec.items(), key=lambda kv: -kv[1])
    top = ranked[:30] + [kv for kv in ranked[30:] if kv[0].startswith("c_")][:10]
    norm = math.sqrt(sum(v * v for _, v in top)) or 1
    doc["vec"] = {w: round(v / norm, 3) for w, v in top}

out = {"built": "2026-12-27", "kind": "sparse-tfidf-concept",
       "topics": docs, "idf": idf, "synonyms": syn, "stop": sorted(STOP)}
dest = os.path.join(ROOT, "site-tree/public_html/hosted/api/meaning-index.json")
with open(dest, "w") as f:
    json.dump(out, f, separators=(",", ":"))
print(len(docs), "topics,", len(idf), "terms,", os.path.getsize(dest), "bytes ->", dest)
