"""Docs-skin catalog stage (split from build_docs_skin.py, 2026-11-28).

Reads every hosted skin JSON and builds the catalog dict the docs pages
render from, plus its serialized form for embedding in docs-skin.js.
"""
import json, os

from .helpers import _extract_hot_list_poles, _layer_val, _compute_first_ladder, _compute_brr_totals

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
skins_dir = os.path.join(ROOT_DIR, "site-tree", "public_html", "hosted", "data", "skins")

prefixes = [
    ("sexcapades", "sex"), ("flexcapades", "flex"), ("poliscapades", "polis"), ("forescapades", "fores"),
    ("chemcapades", "chem"), ("aesthcapades", "aesth"), ("expericapades", "experi"), ("dharmacapades", "dharma"),
    ("mattercapades", "matter"), ("philoscapades", "philo"), ("praxicapades", "praxi"), ("quantacapades", "quanta"),
    ("simulcapades", "simul"), ("techcapades", "tech"), ("theoricapades", "theori"), ("vocapades", "voca"),
    ("nouscapades", "nous"), ("biocapades", "bio"), ("linguacapades", "lingua"), ("fastcapades", "fast"),
    ("dancecapades", "dance"), ("questcapades", "quest"), ("oikoscapades", "oikos"),
    ("metaindabacapades", "meta-indaba"), ("responsacapades", "responsa"), ("tripcapades", "trip"),
    ("sagecapades", "sage"), ("discoursecapades", "discourse"), ("ludocapades", "ludo"),
    ("chronocapades", "chrono"), ("philiacapades", "philia"), ("teleocapades", "teleo"),
    ("nomocapades", "nomo"), ("laborcapades", "labor"), ("kincapades", "kin"),
    ("somacapades", "soma"), ("topocapades", "topo"), ("thanacapades", "thana")
]


def build_catalog():
    catalog = {}

    for sid, pfx in prefixes:
        path = os.path.join(skins_dir, f"{sid}.json")
        with open(path, "r", encoding="utf-8") as fp:
            d = json.load(fp)
        name = d.get("name") or sid.capitalize()
        domain = d.get("domain") or ""
        about = d.get("about") or ""
        meter = d.get("meter") or "interest"

        cats = d.get("categories", [])
        cat_count = len(cats)
        subcat_count = 0
        topic_count = 0
        cats_with_sub = 0
        for c in cats:
            topic_count += len(c.get("topics", [])) + len(c.get("parentTopics", []))
            subs = c.get("subcategories", [])
            if subs:
                cats_with_sub += 1
                subcat_count += len(subs)
                for s in subs:
                    topic_count += len(s.get("topics", [])) + len(s.get("parentTopics", []))

        arch_count, first_ladder_count, first_ladder_mins, ladder_ids = _compute_first_ladder(d.get("samples", {}))
        core_total, deeper_total = _compute_brr_totals(cats, ladder_ids, topic_count)

        if sid == "sexcapades":
            poles = ["give", "receive"]
            topic_term = "kink"
            topics_term = "kinks"
            desc = "kink & sexuality (18+)"
            about_summary = "Intimacy, eroticism, BDSM, power exchange, and relational geometries."
        elif sid == "dancecapades":
            poles = ["lead", "follow"]
            topic_term = "dance"
            topics_term = "partner dances"
            desc = "lead, follow, and move together"
            about_summary = "Leading, following, and the social dance floor."
        elif sid == "questcapades":
            poles = ["run (GM)", "play"]
            topic_term = "game"
            topics_term = "tabletop RPG systems & styles"
            desc = "the tales a table tells"
            about_summary = "Tabletop roleplay systems, playstyles, and table culture."
        elif sid == "flexcapades":
            poles = ["advocacy", "receptivity"]
            topic_term = "topic"
            topics_term = "topics"
            desc = "how you use Flexcapades, and how you want it to grow"
            about_summary = "How you use Flexcapades, and how you want it to grow: the features and flows of the app itself, and live project decisions."
        elif sid == "poliscapades":
            poles = ["advocacy", "receptivity"]
            topic_term = "stance"
            topics_term = "civic & economic stances"
            desc = "politics, economics, and governance"
            about_summary = "Where you stand on the questions that run a country: the economy, healthcare, power, and civil rights."
        elif sid == "forescapades":
            poles = ["advocacy", "receptivity"]
            topic_term = "question"
            topics_term = "convictions & beliefs"
            desc = "religion — Abrahamic faiths"
            about_summary = "What you believe about God, scripture, and the life of faith across Judaism, Christianity, and Islam."
        elif sid == "chemcapades":
            poles = ["advocacy", "receptivity"]
            topic_term = "topic"
            topics_term = "topics"
            desc = "chemistry"
            about_summary = "How molecules combine, what things are made of, and how chemical reactions transform the material world."
        elif sid == "aesthcapades":
            poles = ["advocacy", "receptivity"]
            topic_term = "topic"
            topics_term = "topics"
            desc = "aesthetics & taste"
            about_summary = "What moves you: the art, music, stories, flavors you love, and the taste you trust."
        elif sid == "expericapades":
            poles = ["advocacy", "receptivity"]
            topic_term = "topic"
            topics_term = "topics"
            desc = "experimental physics"
            about_summary = "How experiments should be run: evidence, proof standards, detector limits, and the work of discovery."
        elif sid == "dharmacapades":
            poles = ["advocacy", "receptivity"]
            topic_term = "topic"
            topics_term = "topics"
            desc = "eastern religions"
            about_summary = "How you walk the path: practice, conduct, liberation, and what you hold sacred across Dharmic traditions."
        elif sid == "mattercapades":
            poles = ["advocacy", "receptivity"]
            topic_term = "topic"
            topics_term = "topics"
            desc = "applied physics"
            about_summary = "Where you stand on the stuff of the world: materials, power, energy, and what to build with them."
        elif sid == "philoscapades":
            poles = ["advocacy", "receptivity"]
            topic_term = "topic"
            topics_term = "topics"
            desc = "philosophy"
            about_summary = "Where you stand on the oldest questions: truth, reality, metaphysics, and ethics."
        elif sid == "praxicapades":
            poles = ["advocacy", "receptivity"]
            topic_term = "topic"
            topics_term = "topics"
            desc = "applied mathematics"
            about_summary = "How you model the world: computation, numerical methods, simulation fidelity, and applied math."
        elif sid == "quantacapades":
            poles = ["advocacy", "receptivity"]
            topic_term = "topic"
            topics_term = "topics"
            desc = "theoretical physics"
            about_summary = "Where you stand on the quantum world: foundational reality, quantum interpretations, and cosmic origins."
        elif sid == "simulcapades":
            poles = ["advocacy", "receptivity"]
            topic_term = "topic"
            topics_term = "topics"
            desc = "computational physics"
            about_summary = "What you trust about copies of the world: simulation fidelity, virtual labs, and computational limits."
        elif sid == "techcapades":
            poles = ["advocacy", "receptivity"]
            topic_term = "topic"
            topics_term = "topics"
            desc = "technology"
            about_summary = "Where you stand on the machines we build: artificial intelligence, privacy, attention, and technology ethics."
        elif sid == "theoricapades":
            poles = ["advocacy", "receptivity"]
            topic_term = "topic"
            topics_term = "topics"
            desc = "pure mathematics"
            about_summary = "Where you stand on the foundations of mathematics: truth, rigorous proof, and mathematical beauty."
        elif sid == "vocapades":
            poles = ["advocacy", "receptivity"]
            topic_term = "topic"
            topics_term = "topics"
            desc = "vocation & work"
            about_summary = "What work means to you: purpose, ambition, security, and the shape of a vocation."
        elif sid == "nouscapades":
            poles = ["advocacy", "receptivity"]
            topic_term = "question"
            topics_term = "theories & questions of mind"
            desc = "what counts as a mind"
            about_summary = "What counts as a mind: consciousness, cognition without brains, and intelligence at every scale."
        elif sid == "biocapades":
            poles = ["advocacy", "receptivity"]
            topic_term = "topic"
            topics_term = "topics"
            desc = "life itself"
            about_summary = "What drives evolution, how the genome scripts life, and the boundaries of living systems."
        elif sid == "linguacapades":
            poles = ["advocacy", "receptivity"]
            topic_term = "topic"
            topics_term = "topics"
            desc = "the tongues we think in"
            about_summary = "Where you stand on language: grammar rules, dialect, linguistic relativity, and the world tongues."
        elif sid == "fastcapades":
            poles = ["advocacy", "receptivity"]
            topic_term = "topic"
            topics_term = "topics"
            desc = "the discipline of not eating"
            about_summary = "Fasting in practice and theory: protocols, metabolic health, refeeding, and voluntary abstention."
        else:
            poles = ["advocacy", "receptivity"]
            topic_term = "topic"
            topics_term = "topics"
            desc = domain
            about_summary = about[:120].strip() if about else domain

        catalog[pfx] = {
            "id": sid,
            "prefix": pfx,
            "name": name,
            "brand": f"{pfx.capitalize()}.Capades.IO",
            "desc": desc,
            "domain": domain,
            "about": about or about_summary,
            "aboutSummary": about_summary,
            "meter": meter,
            "type": "activity" if sid in ("sexcapades", "dancecapades", "questcapades") else "stance",
            "poles": poles,
            "topicTerm": topic_term,
            "topicsTerm": topics_term,
            "cats": cat_count,
            "catsWithSub": cats_with_sub,
            "subcats": subcat_count,
            "topics": topic_count,
            "archetypes": arch_count,
            "firstLadder": first_ladder_count,
            "firstLadderMins": first_ladder_mins,
            "coreTotal": core_total,
            "deeperTotal": deeper_total
        }

    catalog_json_str = json.dumps(catalog, indent=2)
    return catalog, catalog_json_str
