#!/usr/bin/env python3
"""Geometry splits/merges (Jason approved 2026-12-16 10:36 CST).

Plan: docs/collaboration/RESEARCH/2026-12-16-clawdia-geometry-migration-plan.md
7 splits (6 crossed-axis topics -> 4 independent end poles; ultralight
dark-matter pole -> fuzzy + QCD axion) and 2 Sex merges (PVC+Vinyl,
Sounding+Urethral). Existing reasons carry to their end pole with IDs
verbatim; the 6 axis-itself reasons retire; fresh reasons bring every
new pole to the floor of two. User ratings are NOT touched here: the
app migration archives axis/lumped/retired-topic ratings in
droppedKeys and the ends start at no position (never averaged, never
converted). Sample fixtures are authored forward deterministically
(axis value -> relative end affinities; merged survivor rating stands,
retired-only rating carries) because samples rate every topic.

Usage: splits_merges.py <skin-file.json> [...]  (edits in place, refuses
if a split/merge was already applied)
"""
import json
import pathlib
import sys

NO_STAT = "No reliable statistic found."

# skin file -> topic -> axes: [(old pole key, neg end, pos end), ...]
# end: (key, label, hovertip, move, [fresh reason texts])
SPLITS = {
    "praxicapades": {"xpr0069": [
        ("idealization-vs-raw-data-wrangling",
         ("clean-mathematical-idealization", "Clean Mathematical Idealization",
          "Abstract the formulation until the structure shows; theorems come from clean idealization.",
          "an idealization so clean it abstracted away the term that ran the system.", []),
         ("messy-raw-data-wrangling", "Messy Raw Data Wrangling",
          "The phenomenon lives in the mess before it is cleaned into someone else's assumptions.",
          "a wrangling-first workflow that found, in the mess, a pattern manufactured by the mess itself.", [])),
        ("pen-and-paper-vs-computational-prototyping",
         ("pen-and-paper-analysis", "Pen-and-Paper Analysis",
          "Derivation by hand is where the structure is actually seen, before any notebook is opened.",
          "a derivation that only became visible once a notebook plotted it.",
          ["holders say pen-and-paper derivation forces every step to be owned, so the structure is seen rather than merely output",
           "a hand derivation travels: it can be checked, taught, and argued with line by line, holders argue, where a notebook state cannot"]),
         ("interactive-computational-prototyping", "Interactive Computational Prototyping",
          "Rapid interactive notebooks let the data answer back at conversational speed.",
          "a prototype whose speed outran the checking it needed.",
          ["holders say interactive prototyping lets the data answer back at conversational speed, so wrong turns cost minutes, not weeks",
           "computational exploration finds the regime worth deriving, holders argue; analysis then explains what prototyping located"])),
    ]},
    "simulcapades": {"xsi0074": [
        ("community-flagship-vs-bespoke-from-scratch",
         ("community-flagship-code", "Community Flagship Code (LAMMPS/OpenFOAM/VASP)",
          "Building on a flagship inherits decades of verification and a community that finds bugs for you.",
          "a flagship whose inherited assumptions silently excluded the holder's physics.",
          ["holders say a flagship's user community is a verification instrument no single group can staff: edge cases get found by other people's science"]),
         ("bespoke-from-scratch-code", "Bespoke From-Scratch Code",
          "Writing bespoke buys exact fit to new physics at the price of re-earning trust.",
          "a bespoke code whose re-earned trust never arrived.",
          ["holders say bespoke code keeps the physics assumptions visible in one's own lines, where a flagship can bury them in defaults"])),
        ("production-engineering-vs-exploratory-prototyping",
         ("production-software-engineering", "Production Software Engineering",
          "Production engineering makes results durable and shareable.",
          "a production process that strangled the exploration it served.",
          ["holders say tests, versioning, and review are what let a result be handed to the next person without a séance"]),
         ("rapid-exploratory-prototyping", "Rapid Exploratory Prototyping",
          "Rapid prototyping makes results possible at all.",
          "a prototype whose shortcuts published an error.",
          ["holders say prototyping speed is a scientific instrument: more hypotheses touched per month, more dead ends buried cheaply"])),
    ]},
    "quantacapades": {"xqa0065": [
        ("solvable-toy-models-vs-realistic-systems",
         ("solvable-toy-models", "Solvable Toy Models (Ising, SYK, 2D CFT)",
          "Solvable systems are where mechanisms are isolated and proven.",
          "a messy-system result no toy anticipated, on a flagship question.", []),
         ("realistic-messy-systems", "Realistic Messy Systems",
          "Nature's actual systems are messy; toy-trained intuition can fail on contact.",
          "a toy model predicting a messy system's behaviour quantitatively.",
          ["holders say disorder, interactions, and finite size are not decorations on the physics; in real materials they are the physics"])),
        ("pen-and-paper-analytical-vs-computer-algebra",
         ("pen-and-paper-analytical", "Pen-and-Paper Analytical",
          "Analytic work is where understanding lives and where errors are owned.",
          "a decisive result that only computation could reach, repeatedly.",
          ["holders say an analytic result explains itself: the dependence on each parameter is visible in the formula, not buried in output"]),
         ("computer-algebra-numerical-assist", "Computer Algebra & Numerical Assist",
          "The frontier's calculations are beyond unaided hands; assist tools extend thought.",
          "an assist-tool result nobody could check by hand that turned out wrong.",
          [])),
    ]},
    "chemcapades": {
        "xch0075": [
            ("human-bench-craft-or-robotic-automation",
             ("human-bench-craft", "Human Bench Craft",
              "Tactile observation — colour shifts, crystallisation behaviour, workup cues — catches phenomena automated pipelines miss.",
              "automated systems demonstrably catching the anomalies humans prize themselves on.",
              ["holders say a trained hand reads a reaction's mood — exotherm, viscosity, colour — before any sensor reports it"]),
             ("robotic-automation", "Robotic Automation",
              "Liquid-handling robots and closed-loop platforms execute reproducible protocols at scale.",
              "robot-run campaigns repeatedly missing what a bench chemist's eye caught in one run.",
              ["holders say automation makes the boring runs identical, so differences in outcome mean chemistry, not technique"])),
            ("mechanistic-hypothesis-or-ml-bayesian-optimization",
             ("mechanistic-hypothesis", "Mechanistic Hypothesis",
              "Understanding why a reaction works yields principles that transfer across substrate classes.",
              "optimized conditions that generalized while mechanistic predictions failed.", []),
             ("ml-bayesian-optimization", "ML / Bayesian Optimization",
              "Bayesian optimization finds global optima in far fewer experiments.",
              "optima that proved to be narrow artifacts no principle could extend.", [])),
        ],
        "xch0047": [
            ("linear-stepwise-or-convergent",
             ("linear-stepwise", "Linear Stepwise",
              "A stepwise plan is simple to execute, troubleshoot, and teach.",
              "convergent plans succeeding on the targets where linearity was trusted.",
              ["holders say linear routes characterize every intermediate, so a failure localizes instead of poisoning a fragment coupling"]),
             ("convergent-modular", "Convergent / Modular",
              "Building fragments in parallel and joining late shortens the longest sequence and raises overall yield.",
              "fragment couplings failing late and expensively.", [])),
            ("biomimetic-or-abiotic",
             ("biomimetic", "Biomimetic",
              "Imitating biosynthesis borrows evolution's solved route to complexity.",
              "abiotic routes reaching the same targets shorter.", []),
             ("abiotic-unnatural-disconnections", "Abiotic / Unnatural Disconnections",
              "Unnatural disconnections reach skeletons no enzyme evolved to make.",
              "biomimetic cascades proving shorter and cleaner on flagship targets.", [])),
        ],
    },
    "theoricapades": {"xth0043": [
        ("concrete-examples-or-general-axioms",
         ("concrete-examples", "Concrete Examples",
          "Start from two or three rich, non-trivial concrete examples (Halmos, Arnold).",
          "a field where example-first development produced a tangle only an axiomatic restart could clean.",
          ["holders say examples keep definitions honest: a definition that excludes the motivating case is wrong, however clean it looks"]),
         ("general-axioms", "General Axioms",
          "Clean general axioms strip away accidental features so the theorem proved is the theorem meant.",
          "an axiomatic framework so clean it excluded the motivating examples.",
          ["holders say axioms are compression: one proof, every structure satisfying them, no re-derivation per example"])),
        ("explicit-computation-or-functorial-abstraction",
         ("explicit-computation", "Explicit Computation",
          "Compute small cases, matrices, tables, and expansions directly.",
          "a universal property that hid the computation users needed.",
          ["holders say computation is the audit: a claim that survives small cases computed by hand has earned its generality"]),
         ("functorial-abstraction", "Functorial Abstraction",
          "Characterizing objects by universal properties says what they are for (Mac Lane).",
          "functorial machinery that answered no question its examples were asking.",
          ["holders say naturality is a constraint with teeth: it rules out constructions that depend on arbitrary choices"])),
    ]},
}

# reason id -> end pole key (existing reasons); RETIRE = axis-itself
ASSIGN = {
    "R:xpr0069:idealization-vs-raw-data-wrangling#1": "clean-mathematical-idealization",
    "R:xpr0069:idealization-vs-raw-data-wrangling#2": "clean-mathematical-idealization",
    "R:xpr0069:pen-and-paper-vs-computational-prototyping#1": "messy-raw-data-wrangling",
    "R:xpr0069:pen-and-paper-vs-computational-prototyping#2": "messy-raw-data-wrangling",
    "R:xsi0074:community-flagship-vs-bespoke-from-scratch#1": "community-flagship-code",
    "R:xsi0074:community-flagship-vs-bespoke-from-scratch#2": "bespoke-from-scratch-code",
    "R:xsi0074:community-flagship-vs-bespoke-from-scratch#3": None,
    "R:xsi0074:production-engineering-vs-exploratory-prototyping#1": "production-software-engineering",
    "R:xsi0074:production-engineering-vs-exploratory-prototyping#2": None,
    "R:xsi0074:production-engineering-vs-exploratory-prototyping#3": "rapid-exploratory-prototyping",
    "R:xqa0065:solvable-toy-models-vs-realistic-systems#1": "solvable-toy-models",
    "R:xqa0065:solvable-toy-models-vs-realistic-systems#2": "realistic-messy-systems",
    "R:xqa0065:solvable-toy-models-vs-realistic-systems#3": "solvable-toy-models",
    "R:xqa0065:pen-and-paper-analytical-vs-computer-algebra#1": "pen-and-paper-analytical",
    "R:xqa0065:pen-and-paper-analytical-vs-computer-algebra#2": "computer-algebra-numerical-assist",
    "R:xqa0065:pen-and-paper-analytical-vs-computer-algebra#3": "computer-algebra-numerical-assist",
    "R:xch0075:human-bench-craft-or-robotic-automation#1": "human-bench-craft",
    "R:xch0075:human-bench-craft-or-robotic-automation#2": "robotic-automation",
    "R:xch0075:human-bench-craft-or-robotic-automation#3": None,
    "R:xch0075:mechanistic-hypothesis-or-ml-bayesian-optimization#1": "mechanistic-hypothesis",
    "R:xch0075:mechanistic-hypothesis-or-ml-bayesian-optimization#2": "ml-bayesian-optimization",
    "R:xch0075:mechanistic-hypothesis-or-ml-bayesian-optimization#3": "ml-bayesian-optimization",
    "R:xch0075:mechanistic-hypothesis-or-ml-bayesian-optimization#4": "mechanistic-hypothesis",
    "R:xch0047:linear-stepwise-or-convergent#1": "linear-stepwise",
    "R:xch0047:linear-stepwise-or-convergent#2": "convergent-modular",
    "R:xch0047:linear-stepwise-or-convergent#3": None,
    "R:xch0047:linear-stepwise-or-convergent#4": "convergent-modular",
    "R:xch0047:biomimetic-or-abiotic#1": "biomimetic",
    "R:xch0047:biomimetic-or-abiotic#2": "abiotic-unnatural-disconnections",
    "R:xch0047:biomimetic-or-abiotic#3": "biomimetic",
    "R:xch0047:biomimetic-or-abiotic#4": "abiotic-unnatural-disconnections",
    "R:xth0043:concrete-examples-or-general-axioms#1": "concrete-examples",
    "R:xth0043:concrete-examples-or-general-axioms#2": "general-axioms",
    "R:xth0043:concrete-examples-or-general-axioms#3": None,
    "R:xth0043:explicit-computation-or-functorial-abstraction#1": "explicit-computation",
    "R:xth0043:explicit-computation-or-functorial-abstraction#2": "functorial-abstraction",
    "R:xth0043:explicit-computation-or-functorial-abstraction#3": None,
}

# ultralight split inside xqa0050: old pole -> [(key,label,hovertip,stat,move,fresh)]
ULTRALIGHT = [
    ("fuzzy-dark-matter", "Fuzzy Dark Matter (Ultralight Wave)",
     "Ultralight bosons ease small-scale puzzles by wave dynamics with kiloparsec de Broglie wavelengths.",
     "No direct measure of this position exists. Labelled proxy: Lyman-alpha forest data press the lightest fuzzy masses (around 10^-22 eV), constraining the fuzzy regime separately from the micro-eV QCD-axion band ADMX scans.",
     "Lyman-alpha forest and substructure data excluding the fuzzy mass window.",
     ["holders say wave dynamics is the point: kiloparsec de Broglie wavelengths smooth cusps and suppress small satellites without baryonic fine-tuning"]),
    ("qcd-axion", "QCD Axion",
     "The Peccei-Quinn axion solves the strong CP problem and can be the dark matter.",
     "Labelled proxy: ADMX first reached DFSZ sensitivity in 2018, excluding QCD axions making all the dark matter at 2.66-2.81 micro-eV (ADMX Collaboration, Phys. Rev. Lett. 120:151301); haloscopes keep scanning the classic band.",
     "haloscope exclusion of the QCD axion's motivated band at DFSZ sensitivity.",
     []),
]
ULTRA_ASSIGN = {
    "R:xqa0050:ultralight-wave-fuzzy-axions#1": "fuzzy-dark-matter",
    "R:xqa0050:ultralight-wave-fuzzy-axions#2": "qcd-axion",
    "R:xqa0050:ultralight-wave-fuzzy-axions#3": "qcd-axion",
}

MERGES = {  # survivor -> (retired, new name, new question)
    "t0154": ("t0155", "PVC / vinyl",
              "Do you wear PVC or vinyl yourself, want it on a partner, or both — and is it the shine, the squeak and crinkle, or the sealed-in feeling?"),
    "t0089": ("t0312", "Sounding / urethral play",
              "Do you slide a sound into your partner's urethra, get sounded yourself, or both — and is it the slow slide, the fullness, or the control of the depth that does it for you?"),
}


def topics_of(data):
    out = {}
    for cat in data.get("categories", []):
        for t in cat.get("topics", []):
            out[t["id"]] = t
        for sub in cat.get("subcategories", []):
            for t in sub.get("topics", []):
                out[t["id"]] = t
    return out


def fresh_reasons(tid, key, texts, start=1):
    return [{"id": f"R:{tid}:{key}#{start + i}", "text": x, "source": "research"}
            for i, x in enumerate(texts)]


def split_axis_topic(tid, topic, axes):
    old_keys = [p["key"] for p in topic["poles"]]
    assert old_keys == [a[0] for a in axes], (tid, old_keys)
    poles, hovertip_poles, research = [], [], {}
    for old_key, neg, pos in axes:
        old_research = topic["research"][old_key]
        for key, label, hovertip, move, fresh in (neg, pos):
            # reasons may sit under either crossed axis pole (Praxi)
            carried = [r for a in axes for r in topic["research"][a[0]]["reasonList"]
                       if ASSIGN[r["id"]] == key]
            reasons = carried + fresh_reasons(tid, key, fresh)
            assert len(reasons) >= 2, (tid, key, len(reasons))
            poles.append({"key": key, "label": label})
            hovertip_poles.append({"label": label, "text": hovertip})
            research[key] = {
                "reasons": "; ".join(r["text"] for r in reasons),
                "statistic": old_research.get("statistic", NO_STAT),
                "move": move,
                "reasonList": reasons,
            }
        retired = [r["id"] for r in old_research["reasonList"] if ASSIGN[r["id"]] is None]
        for rid in retired:
            print(f"retire axis-itself {rid}")
    topic["poles"] = poles
    topic["widget"] = "quad-sliders"
    topic["archetype"] = "multi-affinity"
    topic["research"] = research
    if isinstance(topic.get("hovertip"), dict):
        topic["hovertip"]["poles"] = hovertip_poles
    print(f"split {tid}: 2 axes -> 4 end poles (quad-sliders/multi-affinity)")


def split_ultralight(topic):
    idx = [p["key"] for p in topic["poles"]].index("ultralight-wave-fuzzy-axions")
    old = topic["research"].pop("ultralight-wave-fuzzy-axions")
    new_poles, new_hovertips = [], []
    for key, label, hovertip, stat, move, fresh in ULTRALIGHT:
        carried = [r for r in old["reasonList"] if ULTRA_ASSIGN[r["id"]] == key]
        reasons = carried + fresh_reasons("xqa0050", key, fresh)
        assert len(reasons) >= 2, (key, len(reasons))
        new_poles.append({"key": key, "label": label})
        new_hovertips.append({"label": label, "text": hovertip})
        topic["research"][key] = {
            "reasons": "; ".join(r["text"] for r in reasons),
            "statistic": stat, "move": move, "reasonList": reasons,
        }
    topic["poles"][idx:idx + 1] = new_poles
    topic["widget"] = "star-radar"
    topic["archetype"] = "simplex"
    if isinstance(topic.get("hovertip"), dict) and topic["hovertip"].get("poles"):
        topic["hovertip"]["poles"][idx:idx + 1] = new_hovertips
    # keep research order aligned with pole order
    topic["research"] = {p["key"]: topic["research"][p["key"]] for p in topic["poles"]}
    print("split xqa0050 ultralight -> fuzzy-dark-matter + qcd-axion (4 -> 5 poles)")


def author_samples_axis(data, tid, axes):
    """Sample fixtures rate every topic: axis value v -> relative end
    affinities (100-v)/2 and (100+v)/2 per flank, intensity kept."""
    for sample in (data.get("samples") or {}).values():
        ratings = (sample.get("payload") or {}).get("ratings") or {}
        entry = ratings.get(tid)
        if not isinstance(entry, dict):
            continue
        for flank in ("advocacy", "receptivity"):
            f = entry.get(flank)
            if not isinstance(f, dict):
                continue
            for old_key, neg, pos in axes:
                if old_key not in f:
                    continue
                v = f.pop(old_key)
                if isinstance(v, (int, float)):
                    f[neg[0]] = round((100 - v) / 2)
                    f[pos[0]] = round((100 + v) / 2)


def author_samples_ultralight(data):
    for sample in (data.get("samples") or {}).values():
        ratings = (sample.get("payload") or {}).get("ratings") or {}
        entry = ratings.get("xqa0050")
        if not isinstance(entry, dict):
            continue
        for flank in ("advocacy", "receptivity"):
            f = entry.get(flank)
            if isinstance(f, dict) and "ultralight-wave-fuzzy-axions" in f:
                v = f.pop("ultralight-wave-fuzzy-axions")
                f["fuzzy-dark-matter"] = v
                f["qcd-axion"] = v


def merge_sex(data):
    topics = topics_of(data)
    for survivor_id, (retired_id, name, question) in MERGES.items():
        survivor, retired = topics[survivor_id], topics[retired_id]
        assert survivor["name"] != name, f"{survivor_id} already merged"
        survivor["name"] = name
        survivor["question"] = question
        for flank in ("give", "receive"):
            s_res, r_res = survivor["research"][flank], retired["research"][flank]
            s_res["reasonList"] = s_res["reasonList"] + r_res["reasonList"]
            s_res["reasons"] = "; ".join(r["text"] for r in s_res["reasonList"])
            # statistics name both materials where they differ; keep the
            # survivor's figure and append the retired topic's caveat
            if r_res.get("statistic") and r_res["statistic"] not in s_res.get("statistic", ""):
                s_res["statistic"] = s_res.get("statistic", "") + " " + r_res["statistic"]
        # remove retired topic from its category/subcategory
        for cat in data["categories"]:
            cat["topics"] = [t for t in cat.get("topics", []) if t["id"] != retired_id]
            for sub in cat.get("subcategories", []):
                sub["topics"] = [t for t in sub.get("topics", []) if t["id"] != retired_id]
        # samples: survivor rating stands; retired-only rating carries
        for sample in (data.get("samples") or {}).values():
            payload = sample.get("payload") or {}
            for section in ("ratings", "ratingSources", "annotations", "notes"):
                m = payload.get(section)
                if isinstance(m, dict) and retired_id in m:
                    if survivor_id not in m:
                        m[survivor_id] = m[retired_id]
                    del m[retired_id]
        print(f"merge {retired_id} -> {survivor_id} ({name}); reasons carried IDs verbatim")


def main(paths):
    for path in paths:
        p = pathlib.Path(path)
        skin = p.stem
        data = json.loads(p.read_text(encoding="utf-8"))
        topics = topics_of(data)
        if skin in SPLITS:
            for tid, axes in SPLITS[skin].items():
                split_axis_topic(tid, topics[tid], axes)
                author_samples_axis(data, tid, axes)
        if skin == "quantacapades":
            split_ultralight(topics["xqa0050"])
            author_samples_ultralight(data)
        if skin == "sexcapades":
            merge_sex(data)
        p.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n",
                     encoding="utf-8")
        print("wrote", p)


if __name__ == "__main__":
    main(sys.argv[1:])
