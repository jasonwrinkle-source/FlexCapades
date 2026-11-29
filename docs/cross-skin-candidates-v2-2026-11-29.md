# Cross-Skin Candidate Atlas — Stage 0, Second Pass (Research Corpus)

Date: 2026-11-29. Status: calibration deliverable for Jason's review. Uncommitted; the v1 file (`cross-skin-candidates-2026-11-29.md`, TF-IDF over skin text) is superseded by this pass.

## Method

- **Corpus.** Per-topic research text — the §2 rationale paragraph plus the §3 per-pole reasons from each skin's `<prefix>-research.md` — matched to skin topics by normalised name: **1,666 of 1,700 topics** carry a research chunk (the rest fall back to their hovertip text). This is the corpus Jason proposed: the research behind the taxonomy, not the taxonomy itself.
- **Three scorers.** (a) TF-IDF over the research chunks; (b) TF-IDF over skin text (v1's method, rerun for comparison); (c) **semantic embeddings over the research chunks** (bge-small-en-v1.5, local, no external calls). All pairs are cross-skin only: 1,324,221 pairs under embeddings.
- **Shortlist classified here: 130 pairs** — the top 100 by embedding score, plus the top 20 by skin-TF-IDF and top 10 by research-TFIDF not already included, so the lexical methods' best claims are judged too.
- **Classification standard** (applied by Clawdia, reading both topics' questions, poles, and research): **REAL** — the same underlying question, with poles that correspond; a conversation between the two topics' holders would be one conversation. **SHALLOW** — genuinely related subject matter, but not the same question (includes the parallel-template class: working style, breadth, academic life). **PUN** — the resemblance is lexical or structural accident; no shared question.
- **Caveats, stated once:** the classifier is the same agent who wrote the research corpus, so this is a rerank, not a blind review — Jason's spot-check is the blind element. One author's voice across all 22 research documents may inflate embedding similarity for same-register topics. Skin JSONs were unchanged during the run.

## The known-pairs scoreboard

Six pairs discussed before this pass, under every method (ranks; denominators differ — v1 ranked 143,885 pairs, the TF-IDF reruns rank only non-zero pairs, embeddings rank all 1,324,221):

| Pair | v1 skin TF-IDF | skin TF-IDF rerun | research TF-IDF | research embeddings |
|---|---|---|---|---|
| Simul “Black box” ↔ Experi “Machine learning” | 20 | 14 | 7,956 | **27** |
| Philos “Meaning of a life” ↔ Nous “Meaning is something selves do” | 38 | 22 | 10,962 | **59** |
| Theori “One true mathematics or many?” ↔ Fores “One God or many gods” | 52 | zero similarity | 44,331 | **195** |
| Tech “Transhumanism” ↔ Aesth “Enhancement” | 195 | 213 | 11,241 | **286** |
| Fores “Grace” ↔ Dharma “Self-Power vs. Other-Power” | 866 | 704 | 11,487 | **2,097** |
| Fores “The canon” ↔ Aesth “Taste authority” | 160 | 408 | 12,638 | **202,742** |

Readings: **TF-IDF over the research text is worse than TF-IDF over the skin text, on every known pair** — long research chunks dilute the discriminative terms in generic academic vocabulary. Jason's hypothesis pays off only when the research corpus is read *semantically*: embeddings over the research rescue four of six known pairs into or near reviewable range. But the two hardest pairs stay hard: Grace ↔ Self-Power improves five-fold yet remains at 2,097 (its vocabulary is split between two religious registers), and Canon ↔ Taste authority collapses entirely — that link is *analogical* (who may authoritatively judge?) rather than topical, and no scorer tried here can see analogy. Any atlas built from top-N candidate generation alone will systematically miss the analogy class.

## Verdict tally and the Stage 0 gate

| Band | REAL | SHALLOW | PUN | REAL rate |
|---|---|---|---|---|
| Embeddings top 100 | 62 | 35 | 3 | **62%** |
| TF-IDF additions (30) | 7 | 4 | 19 | 23% |
| **All 130** | **69** | **39** | **22** | 53% |

The feasibility study's Stage 0 gate was ~50% meaningful on review of the top 100. **The embedding method clears it (62%)** — with two honest qualifications:

1. **Clusters.** The 62 REAL pairs are not 62 independent links. The determinism/randomness debate alone accounts for 9 pairs (reached via Quanta, Simul, Praxi, Nous topics in combination); discrete-vs-continuous 3; the pure/use-inspired/applied Purpose divide 4; trust-and-verify 4; the bench-automation debate 4; the realism family ~6. Merging cluster duplicates, the top 100 yields **roughly 40 distinct debates**. Still a real atlas nucleus — but an atlas builder must deduplicate by debate, not by pair, or the map will look nine times more certain about determinism than about anything else.
2. **Coverage is lopsided.** The REAL links concentrate in the STEM/philosophy cluster (Quanta, Simul, Theori, Praxi, Philos, Chem, Matter, Experi, Nous, Bio) whose skins genuinely share debates. Fast ↔ Fores contributes mostly domain-mates (SHALLOW) and one Fast topic (“Does a fast without prayer count?”) is a hub artifact, paired with **nine** different Fores topics, almost all falsely. Sex, Dance, and Quest topics barely appear except as PUNs — their research text is thin (single-position affinity topics with template rationale paragraphs), so the embedder has almost nothing to grip. That is a corpus limitation, not evidence those skins have no cross-links.

## What the failure modes teach

- **Domain-clustering** is the embeddings' characteristic error (Fast ↔ Fores): same field, different question. The classification step — human or LLM with the pole-citation requirement — is what separates these; raw scores cannot.
- **The pole-label trap** (#114): identical pole labels (Trust / … / Distrust) on unrelated questions. Pole *names* must never be evidence; pole *meanings* must.
- **Hub topics** (Matter “Autonomous Self-Driving Labs”, Fores “Fasting”, the Fast prayer topic) attract many pairings; an atlas should cap links per topic and keep the best.
- **The analogy class is unreachable by candidate generation** at any top-N worth reviewing (Canon ↔ Taste at 202,742). If that class matters, it needs a different instrument — e.g. structural search over pole *shapes* (authority, trust, purity gradients) rather than text.

## Recommendation

The prospectus survives, narrowed. An embedding-over-research atlas of the overlapping STEM/philosophy skins is buildable today and clears the agreed gate; the full 22-skin analogy atlas is not delivered by this method and should not be promised from it. Next steps, if Jason wants them: (1) spot-check the REAL list below — the verdicts are written to be disagreed with; (2) deduplicate REAL pairs into debates; (3) treat Sex/Dance/Quest and the analogy class as separate, harder problems, not as failures of this pass.

---

## The classified shortlist


## REAL — same underlying question (69)

### #1. [praxi] Purpose ↔ [theori] Purpose
Scores: embed 0.9452 · research-TFIDF 0.5975 · skin-TFIDF 0.8509 · same-name
A: The skin-defining divide — where do you stand, from the applied side?
B: The skin-defining divide — where do you stand?
**REAL** — Shared Q: is mathematics justified by itself, by the uses it unlocks, or by what it does? Poles: Pure↔Pure; Use-inspired↔Use-Inspired Basic Research (Pasteur's Quadrant); Applied↔Applied. A twin — the same debate in the applied and pure rooms.

### #2. [quanta] Mathematics ↔ [theori] Mathematics
Scores: embed 0.9287 · research-TFIDF 0.454 · skin-TFIDF 0.9034 · same-name
A: Is mathematics discovered or invented?
B: Is math discovered or invented?
**REAL** — Shared Q: is mathematics discovered or invented? Poles identical in both: Discovered; Invented, then discovered; Invented. A twin.

### #3. [quanta] Determinism ↔ [simul] Determinism underneath
Scores: embed 0.9103 · research-TFIDF 0.3451 · skin-TFIDF 0.4353
A: Is the universe deterministic or intrinsically random?
B: Is nature at bottom a fixed rule, with quantum randomness only how it looks, or is randomness real?
**REAL** — Shared Q: is randomness in the world or only in our description of it? Poles: Strict Determinism↔Fully deterministic underneath; Mostly deterministic↔Deterministic underneath, random on top; Irreducible Randomness↔Random at bottom.

### #6. [fast] Retreat vs. communal fasting ↔ [fores] Fasting
Scores: embed 0.8953 · research-TFIDF 0.5857 · skin-TFIDF 0.3896
A: Is fasting a solitary discipline or a communal one?
B: Are there prescribed communal fasts, or is fasting a voluntary private discipline?
**REAL** — Shared Q: is fasting a solitary discipline or a communal, prescribed one? Poles: Solitary Retreat↔Fasting is voluntary and private; Communal & Calendar-Bound↔Prescribed communal fasts. Cross-domain (practice skin ↔ religion skin) and genuinely the same question.

### #7. [praxi] Predictability ↔ [simul] Predictability
Scores: embed 0.8943 · research-TFIDF 0.3651 · skin-TFIDF 0.3173 · same-name
A: Is the world predictable or random?
B: Is your simulation a clockwork or a dice roll?
**REAL** — Shared Q: is the world deterministic, lawful-with-noise, or irreducibly stochastic? Poles identical: Deterministic; Laws with noise; Stochastic.

### #9. [philos] The Metaphysics of Time ↔ [quanta] Time
Scores: embed 0.8871 · research-TFIDF 0.4871 · skin-TFIDF 0.4445
A: What exists in time — only now, or past and future too?
B: Does time flow, or is reality an unchanging 4D block?
**REAL** — Shared Q: what exists in time — only the present, a growing past, or the whole block? Poles: Presentism↔Presentism / Dynamic Time; Growing Block↔Growing Block; Eternalism↔Block Universe / Eternalism (Quanta adds Emergent Thermodynamic Time).

### #10. [simul] Continuity ↔ [theori] Continuity
Scores: embed 0.8868 · research-TFIDF 0.3552 · skin-TFIDF 0.6476 · same-name
A: Is the world continuous or discrete — and does your simulation treat it that way?
B: Do you live in the discrete world or the continuous one?
**REAL** — Shared Q: is the world's grain continuous or discrete? Poles: Continuum↔Continuous; Discrete↔Discrete; Simul adds the middle 'Continuum from discrete'.

### #12. [philos] Scientific realism ↔ [quanta] Theory status
Scores: embed 0.8838 · research-TFIDF 0.3166 · skin-TFIDF 0.091
A: Does science tell us what the world is like, or only give us tools for predicting it?
B: Do physical theories describe reality, or just predict observations?
**REAL** — Shared Q: do our best theories describe reality or only predict? Poles 1:1 — Realist↔Realism; Structural realist↔Structural Realism; Instrumentalist↔Instrumentalism.

### #14. [chem] Human Craftsmanship vs. Automated & ML-Driven Labs ↔ [matter] Autonomous Self-Driving Labs vs. Artisanal Synthesis Craft
Scores: embed 0.8793 · research-TFIDF 0.2057 · skin-TFIDF 0.3385
A: Should chemical discovery center on skilled human hands and mechanistic intuition, or shift toward robotic synthesis platforms steered by machine learning?
B: Should next-generation materials synthesis be driven by closed-loop self-driving labs, human-in-the-loop automation, or artisanal bench craft?
**REAL** — Shared Q: should discovery be led by skilled human hands or by automated, ML-steered platforms? Poles: Human Bench Craft↔Artisanal Hands-On Experimental Craft; (middle human-in-the-loop forms correspond); Robotic Automation↔Closed-Loop Self-Driving Robotic Labs.

### #17. [quanta] Information ↔ [simul] Is the universe a computation?
Scores: embed 0.8744 · research-TFIDF 0.2411 · skin-TFIDF 0.3469
A: Is information the stuff of reality, or just a way of describing it?
B: Is the universe at bottom a computation made of information, or is physical stuff the real thing?
**REAL** — Shared Q: is information the stuff of reality or a way of describing it? Poles: Fundamental ('It from Bit')↔The universe is a computation; Information as structure↔A useful description, not the stuff (roughly); Derived↔Matter and fields are fundamental.

### #19. [chem] Dissemination ↔ [matter] Intellectual property
Scores: embed 0.8677 · research-TFIDF 0.3453 · skin-TFIDF 0.2807
A: Do you publish openly, or patent and protect?
B: Should breakthrough applied physics be patented for commercial spin-outs or published openly?
**REAL** — Shared Q: should results be published openly or protected first? The middle pole is literally shared: Patent, then publish↔Patent, then publish; Publish↔Open Academic Publishing; Patent↔Commercial Patents & Spin-Out Startups.

### #20. [philos] Logic & Paradox ↔ [theori] Excluded middle
Scores: embed 0.8677 · research-TFIDF 0.3006 · skin-TFIDF 0.1381
A: Must every proposition be strictly true or false, or should logic tolerate truth-value gaps and local contradictions?
B: Is proof by contradiction genuine knowledge?
**REAL** — Shared Q: must every proposition be true or false, or can logic tolerate gaps and contradictions? Poles: Classical Bivalence↔Classical Logic; Paraconsistent / Intuitionist↔Constructive Logic (the excluded middle is the shared test case).

### #21. [praxi] Models ↔ [theori] Continuity
Scores: embed 0.8675 · research-TFIDF 0.2811 · skin-TFIDF 0.5161
A: Do you model with continuous flows or discrete systems?
B: Do you live in the discrete world or the continuous one?
**REAL** — Shared Q: do you represent the world with continuous flows or discrete systems? Poles: Continuous↔Continuous; Discrete↔Discrete; Praxi adds Hybrid models. Part of the discrete/continuous cluster with #10 and #29.

### #23. [quanta] Determinism ↔ [simul] Predictability
Scores: embed 0.8571 · research-TFIDF 0.133 · skin-TFIDF 0.1025
A: Is the universe deterministic or intrinsically random?
B: Is your simulation a clockwork or a dice roll?
**REAL** — Determinism cluster (cf. #3, #7): same axis, poles correspond (Strict Determinism↔Deterministic; Irreducible Randomness↔Stochastic).

### #25. [chem] Sustainability ↔ [matter] Lifecycle Sustainability of Materials Innovation
Scores: embed 0.8546 · research-TFIDF 0.1624 · skin-TFIDF 0.1863
A: Should environmental sustainability constrain fundamental reaction discovery from day one, or be addressed downstream during industrial optimization?
B: Should materials physics optimize figures of merit first or enforce lifecycle sustainability from day one? (Ashby 2012)
**REAL** — Shared Q: when in a discovery's life must its environmental cost be paid — at design, at scale-up, or never as a constraint? Poles: Strict Green-By-Design↔Reject Toxic / Non-Circular Tech Upfront; Pragmatic Sustainability↔Co-Optimize Performance & Lifecycle; Unfettered Fundamental Inquiry↔Solve Performance First, Green Later.

### #26. [praxi] The Computational Architecture Quartet ↔ [simul] Computational Methods
Scores: embed 0.854 · research-TFIDF 0.2439 · skin-TFIDF 0.3754
A: Which computational architecture is your native weapon?
B: Which computational physics methodology is your primary weapon?
**REAL** — Shared Q: which computational method is your native weapon? Poles overlap substantially — mesh/PDE solvers, particle & Monte Carlo, discrete networks & agents; Praxi adds Neural Operators & AI Surrogates, Simul splits out Electronic Structure. Near-twin.

### #27. [experi] Machine learning ↔ [simul] Black box
Scores: embed 0.8522 · research-TFIDF 0.2179 · skin-TFIDF 0.434
A: Do you trust the machine learning, or verify everything it says?
B: Do you trust the solver, or do you verify it first?
**REAL** — Shared Q: how much do you trust an opaque computational tool before verifying it? Poles near-identical: Trust↔Trust; Selective verification↔Verify the load-bearing parts; Verify↔Verify. (This pair sat at #20 in the v1 skin-text list.)

### #28. [chem] Critical elements ↔ [matter] Critical Minerals & Material Circularity Constraint
Scores: embed 0.8513 · research-TFIDF 0.1755 · skin-TFIDF 0.145
A: When a critical element runs short, is that a design problem, a supply problem, or a power problem?
B: How strongly should critical-mineral scarcity and recyclability constrain new device physics? (Graedel 2015; Olivetti 2017)
**REAL** — Shared Q: how should scarcity of critical elements constrain design? Partial mapping — Matter's topic is single-pole (Earth-Abundant & Recyclable Design Mandate), which corresponds to Chem's 'Design problem' answer to its three-way question (design / supply / geopolitical).

### #29. [praxi] Models ↔ [simul] Continuity
Scores: embed 0.8499 · research-TFIDF 0.2502 · skin-TFIDF 0.3911
A: Do you model with continuous flows or discrete systems?
B: Is the world continuous or discrete — and does your simulation treat it that way?
**REAL** — Discrete/continuous cluster (cf. #10, #21): Continuous↔Continuum; Discrete↔Discrete; Hybrid↔Continuum from discrete.

### #30. [simul] Ethics of simulated minds ↔ [tech] Moral status of machine minds
Scores: embed 0.8492 · research-TFIDF 0.3073 · skin-TFIDF 0.2862
A: If we build a mind inside a simulation, do we owe it anything?
B: If a machine mind is conscious, do we owe it anything, or is it still a tool?
**REAL** — Shared Q: if a created mind is conscious, do we owe it anything? Poles: The regard owed to a mind↔Conscious machines count; Caution, because we might↔Relations matter (roughly); No duty owed↔Machines are tools.

### #31. [experi] Discovery strategy ↔ [simul] Purpose
Scores: embed 0.8482 · research-TFIDF 0.127 · skin-TFIDF 0.0457
A: Do you design experiments to test theories or to explore the unknown?
B: Do you simulate to discover new physics, or to verify what you already think is true?
**REAL** — Shared Q: is the work aimed at testing what we believe or exploring what we don't? Poles: Theory-Driven Testing↔Verification; Discovery-Driven Exploration↔Discovery; Experi adds the middle 'Test, then explore'.

### #32. [experi] Authorship & Credit in Large Collaborations ↔ [theori] Authorship & Credit in Collaboration
Scores: embed 0.8458 · research-TFIDF 0.2409 · skin-TFIDF 0.281
A: How should large experiments assign authorship credit so detector builders, shift-takers, software engineers, and lead analysts are all treated fairly?
B: When five—or five hundred—mathematicians prove something together, how should authorship and credit be recorded?
**REAL** — Shared Q: how should credit be recorded when hundreds or thousands produce one result? Poles: Strict Alphabetical Equal Credit↔Alphabetical & Egalitarian (Erdős); Granular CRediT & Role Attribution↔Contribution-Tracked (Mathlib / Polymath); Small-Team Earned Lead Authorship↔Single-Author Ownership (roughly). A twin.

### #33. [praxi] Cognitive Working Style ↔ [quanta] Toy Models vs. Realistic Complexity & Analytic vs. Symbolic Tools
Scores: embed 0.8443 · research-TFIDF 0.2026 · skin-TFIDF 0.1511
A: Where do you feel sharpest cognitively when attacking a modeling problem? (Tukey 1962; Donoho 2017)
B: Where do you sit on toy models vs. realistic complexity and pen-and-paper vs. computational tools?
**REAL** — Shared Q (two crossed axes): clean idealisation or messy data? pen-and-paper or interactive computation? Both switchboxes correspond axis-for-axis. A twin.

### #34. [experi] Dark Matter Search Complementarity Strategy ↔ [quanta] Dark Matter Theory Landscape
Scores: embed 0.8433 · research-TFIDF 0.3477 · skin-TFIDF 0.1266
A: With the classic TeV WIMP window tightly constrained near the neutrino fog, which experimental dark-matter channel holds the strongest discovery promise?
B: Which theoretical dark-matter candidate class do you find most compelling?
**REAL** — Shared Q: where will dark matter show itself first? Experi's channels and Quanta's candidate classes interlock: Underground Direct Recoil↔WIMPs & Thermal Dark Sectors; Axion Haloscopes↔Ultralight Wave / Fuzzy Axions. Experiment and theory halves of one debate.

### #35. [philos] Scientific realism ↔ [theori] The Mathematical Universe
Scores: embed 0.8427 · research-TFIDF 0.113 · skin-TFIDF 0.1076
A: Does science tell us what the world is like, or only give us tools for predicting it?
B: Is reality made of mathematics, or is mathematics made by human minds?
**REAL** — Shared Q: is reality itself mathematical, structured, or our construction? Poles: Realist↔Radical Mathematical Realism; Structural realist↔Structural realism (the same named position in both skins); Instrumentalist↔Epistemic Anti-Realism.

### #36. [quanta] Universes ↔ [theori] Set-Theoretic Universe vs. Multiverse
Scores: embed 0.8415 · research-TFIDF 0.1651 · skin-TFIDF 0.1763
A: Are there other universes?
B: Since the Continuum Hypothesis is independent of ZFC, does it still have a single definite truth value in one true universe of sets, or are there many equally real set-theoretic worlds?
**REAL** — Shared Q: does multiplicity mean many real worlds, or one world incompletely described? Poles: Multiverse↔Full Set-Theoretic Multiverse; Undecided↔Pragmatic Working Pluralism; One Universe↔Unique True Universe (V). The same logical shape in cosmology and set theory — an analogy that holds because the argument, not the vocabulary, is shared.

### #42. [nous] Platonic Space of Patterns ↔ [theori] Unreasonable Effectiveness & Indispensability
Scores: embed 0.8394 · research-TFIDF 0.0964 · skin-TFIDF 0.0627
A: Do mathematical and anatomical patterns inhabit an objective space that living matter taps into, or arise solely from local physics?
B: Why do abstract structures like Riemannian geometry, group representations, and Hilbert spaces turn out to describe physical reality with uncanny accuracy?
**REAL** — Shared Q: why do abstract patterns and mathematics fit the world so well — because they live somewhere real, or because we filter for them? Poles: Non-Physical Form Attractors↔Autonomous Platonic Harmony / Quine–Putnam Indispensability; Purely Emergent Physical Dynamics↔Cognitive & Structural Filtering.

### #47. [fast] Giving and the fast ↔ [fores] Tithing and giving
Scores: embed 0.8379 · research-TFIDF 0.4122 · skin-TFIDF 0.1706
A: Is giving to the poor part of the fast, or a separate good?
B: Must Christians give a tenth of their income, or give proportionately as they are able?
**REAL** — Shared Q: is giving to the poor a required part of religious observance or a free extra? Poles: Giving is part of the fast↔A fixed portion is obligatory; Giving is separate↔Giving is voluntary. Weak but genuine.

### #49. [praxi] Predictability ↔ [quanta] Determinism
Scores: embed 0.8377 · research-TFIDF 0.2098 · skin-TFIDF 0.3035
A: Is the world predictable or random?
B: Is the universe deterministic or intrinsically random?
**REAL** — Determinism cluster (cf. #3): Deterministic↔Strict Determinism; Stochastic↔Irreducible Randomness.

### #50. [chem] Experimentation ↔ [matter] Autonomous Self-Driving Labs vs. Artisanal Synthesis Craft
Scores: embed 0.8368 · research-TFIDF 0.2399 · skin-TFIDF 0.3052
A: Does theory lead the bench, or the bench lead theory?
B: Should next-generation materials synthesis be driven by closed-loop self-driving labs, human-in-the-loop automation, or artisanal bench craft?
**REAL** — Shared Q: who or what should lead the bench — hands, computation, or autonomy? Poles: Bench Supremacy↔Artisanal Hands-On Experimental Craft; Autonomous Self-Driving Labs↔Closed-Loop Self-Driving Robotic Labs; Synergistic Co-Equal Loop↔Human-in-the-Loop Assisted Automation. Second node of the automation debate (cf. #14).

### #51. [matter] Orientation ↔ [theori] Purpose
Scores: embed 0.8353 · research-TFIDF 0.2924 · skin-TFIDF 0.1873
A: Even inside applied physics, do you lean toward the fundamental or the applied?
B: The skin-defining divide — where do you stand?
**REAL** — The Purpose divide inside applied physics (cf. #1): Fundamental↔Pure; Use-inspired↔Use-Inspired Basic Research; Applied↔Applied.

### #52. [quanta] Theory status ↔ [theori] The Mathematical Universe
Scores: embed 0.8345 · research-TFIDF 0.1793 · skin-TFIDF 0.2678
A: Do physical theories describe reality, or just predict observations?
B: Is reality made of mathematics, or is mathematics made by human minds?
**REAL** — Cf. #35 from the Quanta side: Realism↔Radical Mathematical Realism; Structural Realism↔Structural realism; Instrumentalism↔Epistemic Anti-Realism.

### #54. [quanta] Mathematics ↔ [theori] Foundations of Mathematics
Scores: embed 0.8338 · research-TFIDF 0.1521 · skin-TFIDF 0.1891
A: Is mathematics discovered or invented?
B: What is mathematics, at bottom?
**REAL** — Shared Q: what is mathematics, at bottom? Theori's own text calls discovered/invented 'the folk version of the ontology question'. Poles: Discovered↔Platonism; Invented↔Formalism / Intuitionism; Invented, then discovered↔Structuralism (roughly).

### #58. [fast] Primary purpose ↔ [fores] Asceticism vs. Sanctified Joy
Scores: embed 0.8327 · research-TFIDF 0.3992 · skin-TFIDF 0.0
A: What is the highest, most legitimate purpose of voluntary abstention from food?
B: Is God drawn nearer through bodily renunciation or through joyful celebration of creation's gifts?
**REAL** — Shared Q: what is abstention FOR — sacred devotion, or other goods? Poles: Sacred Devotion & Obedience↔Fasting & Restraint (as the path to God); Metabolic / Clarity / Protest poles↔the Feasting & Gratitude side's claim that the good lies elsewhere. Weak-moderate but genuine.

### #59. [nous] Meaning is something selves do ↔ [philos] Meaning of a life
Scores: embed 0.8326 · research-TFIDF 0.1282 · skin-TFIDF 0.366
A: Is meaning found, or made?
B: Is there a fact about what makes a life meaningful, or does each person make that, or is there none?
**REAL** — Shared Q: is meaning found or made? Poles: Meaning is found↔Objective meaning; Meaning is made↔Created meaning; Philos adds No meaning. (Known pair — embedding rank 59, vs 22 by skin TF-IDF and 10,962 by research TF-IDF.)

### #60. [philos] The Ontology of Universals ↔ [theori] Foundations of Mathematics
Scores: embed 0.8325 · research-TFIDF 0.1172 · skin-TFIDF 0.0
A: Do universals — redness, justice, triangularity — really exist?
B: What is mathematics, at bottom?
**REAL** — Shared Q: do abstract entities (universals / mathematical objects) exist independently? Triangularity is Philos's own example. Poles: Platonic Realism↔Platonism; Nominalism↔Formalism (roughly); Conceptualism↔Intuitionism (roughly). Partial but real.

### #61. [chem] Lab method ↔ [matter] Autonomous Self-Driving Labs vs. Artisanal Synthesis Craft
Scores: embed 0.8323 · research-TFIDF 0.1046 · skin-TFIDF 0.1054
A: Do you work with your hands, or let machines do it?
B: Should next-generation materials synthesis be driven by closed-loop self-driving labs, human-in-the-loop automation, or artisanal bench craft?
**REAL** — Shared Q: hands or machines at the bench? Poles 1:1 — Hands-On↔Artisanal Hands-On Experimental Craft; Hybrid workflow↔Human-in-the-Loop Assisted Automation; Automated↔Closed-Loop Self-Driving Robotic Labs. Third node on the same Matter hub topic (cf. #14, #50).

### #63. [bio] Plant signaling ↔ [nous] Plants & Fungal Networks
Scores: embed 0.8321 · research-TFIDF 0.2771 · skin-TFIDF 0.1964
A: Do forests communicate through fungal networks and airborne signals?
B: Do trees and mycorrhizal networks possess a slow, non-neural form of intelligence and experience?
**REAL** — Shared Q: is plant/fungal signalling mere chemistry, or communication with something like awareness? Poles: A wood-wide web↔Slow Vegetative Awareness; Chemistry, not conversation↔Non-Conscious Signaling. Nous pushes one step further (experience), but the dividing line is the same.

### #65. [quanta] Quantum Interpretations ↔ [simul] Determinism underneath
Scores: embed 0.8315 · research-TFIDF 0.1132 · skin-TFIDF 0.1249
A: What is the true nature of the quantum state?
B: Is nature at bottom a fixed rule, with quantum randomness only how it looks, or is randomness real?
**REAL** — Shared Q: is quantum randomness fundamental or apparent? The interpretations divide on exactly this: Many-Worlds / De Broglie-Bohm↔Fully deterministic underneath; GRW / Objective Collapse↔Random at bottom; Copenhagen↔Deterministic underneath, random on top (roughly).

### #67. [praxi] Deterministic Chaos vs. Stochastic Modeling ↔ [simul] Predictability
Scores: embed 0.8311 · research-TFIDF 0.169 · skin-TFIDF 0.1298
A: Should irregular empirical time series be modeled as low-dimensional deterministic chaos or stochastic processes? (Lorenz 1963; Strogatz 1994)
B: Is your simulation a clockwork or a dice roll?
**REAL** — Shared Q: is irregular behaviour hidden deterministic order or genuine stochasticity? Poles: Low-Dim Deterministic Attractors↔Deterministic; Fundamentally Stochastic Processes↔Stochastic; the middle poles correspond. Determinism cluster at the modelling bench.

### #68. [chem] Lab method ↔ [experi] Presence
Scores: embed 0.8311 · research-TFIDF 0.109 · skin-TFIDF 0.335
A: Do you work with your hands, or let machines do it?
B: Do you work hands-on at the detector, or run it remotely?
**REAL** — Shared Q: must the scientist's hands be on the apparatus? Poles 1:1 — Hands-On↔Hands-on; Hybrid workflow↔Hybrid rotation; Automated↔Remote. (Chem 'Lab method' also links at #61 — same topic, two genuine mates in different skins.)

### #69. [praxi] Values ↔ [theori] Values
Scores: embed 0.8297 · research-TFIDF 0.3009 · skin-TFIDF 0.2775 · same-name
A: Do you value a beautiful model or an effective one?
B: What makes good math — a beautiful proof, or a powerful theorem?
**REAL** — Shared Q: is elegance or effectiveness the criterion of worth? Poles: Elegance↔Elegance; Effectiveness↔Power; Praxi adds the synthesis pole 'Elegant because effective'. A twin.

### #72. [quanta] Mathematical Rigor in Quantum Field Theory ↔ [theori] Proof
Scores: embed 0.8292 · research-TFIDF 0.1503 · skin-TFIDF 0.2505
A: How much mathematical rigor should quantum field theory demand before trusting its results?
B: Do you trust formal rigor, or mathematical intuition?
**REAL** — Shared Q: how much rigour is owed before a result is trusted? Poles: Physical Path-Integral Intuition↔Intuition; Selective Rigorous Anchors↔Intuition-guided rigor; Axiomatic & Constructive QFT Mandate↔Rigor.

### #73. [quanta] Where does quantum probability come from? ↔ [simul] Determinism underneath
Scores: embed 0.8292 · research-TFIDF 0.0923 · skin-TFIDF 0.1439
A: Is quantum probability a law of nature, a fact about branching, a measure of belief, or a collapse rate?
B: Is nature at bottom a fixed rule, with quantum randomness only how it looks, or is randomness real?
**REAL** — Shared Q refined: where does quantum probability come from — law, branching, belief, or collapse? Poles: Fundamental (Born rule)↔Random at bottom; Emergent (branching)↔Fully deterministic underneath; Objective (collapse)↔Random at bottom by another route. Determinism cluster.

### #74. [chem] Catalyst Discovery Mode ↔ [matter] Materials discovery
Scores: embed 0.8289 · research-TFIDF 0.1192 · skin-TFIDF 0.0904
A: Do breakthrough catalysts emerge mainly from first-principles steric/electronic design, or from systematically screening large ligand-solvent-additive arrays?
B: Do you discover new materials on a supercomputer or by mixing chemicals in the lab?
**REAL** — Shared Q: do breakthroughs come from rational design or from search? Poles: Rational Mechanistic Design↔Rational Computational Design; Mechanism-Guided Screening↔Design-build loop; High-Throughput & Combinatorial↔Edisonian Empirical Synthesis.

### #75. [praxi] Model complexity ↔ [quanta] Toy Models vs. Realistic Complexity & Analytic vs. Symbolic Tools
Scores: embed 0.8282 · research-TFIDF 0.1564 · skin-TFIDF 0.2
A: Do you prefer illuminating toy models or high-fidelity simulation ensembles?
B: Where do you sit on toy models vs. realistic complexity and pen-and-paper vs. computational tools?
**REAL** — Shared Q: toy model or realistic complexity? Poles: Occam's Minimalist Toy Model↔Solvable Toy Models; Multi-Physics High-Fidelity Ensemble↔Realistic Messy Systems. Partial — Quanta's second axis (pen-and-paper vs computation) has no Praxi counterpart here (it appears at #33).

### #76. [bio] Animal consciousness ↔ [nous] Animal Consciousness Frontier
Scores: embed 0.8281 · research-TFIDF 0.2511 · skin-TFIDF 0.4592
A: How far down the tree does experience go?
B: How far down the evolutionary tree does genuine subjective experience reach?
**REAL** — Shared Q: how far down the tree of life does experience reach? Poles: Widespread↔Insects & Arthropods Included / Basal Cellular Sentience; Rare and recent↔Vertebrate & Cephalopod Core. A twin.

### #77. [experi] Uncharted Discovery vs. Independent Replication ↔ [simul] Purpose
Scores: embed 0.8281 · research-TFIDF 0.0796 · skin-TFIDF 0.0418
A: How should experimental effort balance racing into unexplored phenomena versus dedicating premier apparatus and careers to reproducing and auditing others' headline claims?
B: Do you simulate to discover new physics, or to verify what you already think is true?
**REAL** — Shared Q: discovery or verification — where should effort go? Poles 1:1: Chasing Uncharted Anomalies↔Discovery; Rigorous Independent Verification↔Verification. Cf. #31.

### #78. [bio] Essence of being alive ↔ [nous] What makes something alive?
Scores: embed 0.8281 · research-TFIDF 0.0757 · skin-TFIDF 0.0937
A: What is the single most fundamental hallmark distinguishing living systems from complex chemistry?
B: What does a thing need before you call it alive?
**REAL** — Shared Q: what makes something alive? Poles correspond as criteria: Self-Replicating Information↔Reproduction; Metabolic Autopoiesis↔Self-maintenance; Thermodynamic Dissipation↔A pattern that persists (roughly). Nous frames it as a radar of independent marks rather than a single hallmark — same question, wider answer space.

### #79. [praxi] Modeling values ↔ [theori] Proof
Scores: embed 0.8277 · research-TFIDF 0.135 · skin-TFIDF 0.1836
A: Does applied math require rigorous mathematical proofs or working solutions?
B: Do you trust formal rigor, or mathematical intuition?
**REAL** — Shared Q: how much rigour does applied work owe? Poles: Pure Rigor↔Rigor; Rigorous enough to trust↔Intuition-guided rigor (roughly); Pragmatic Engineering Utility↔Intuition (roughly — utility as the licence intuition claims). Rigor cluster with #72.

### #81. [matter] Orientation ↔ [praxi] Purpose
Scores: embed 0.8274 · research-TFIDF 0.2567 · skin-TFIDF 0.3129
A: Even inside applied physics, do you lean toward the fundamental or the applied?
B: The skin-defining divide — where do you stand, from the applied side?
**REAL** — Purpose family (cf. #1, #51): Fundamental↔Pure; Use-inspired↔Use-inspired; Applied↔Applied.

### #84. [matter] Baseload ↔ [polis] Nuclear power
Scores: embed 0.827 · research-TFIDF 0.1946 · skin-TFIDF 0.2184
A: Should clean energy rely on centralized high-density nuclear/fusion or distributed solid-state solar/storage?
B: Whether nuclear energy has a place in the energy mix.
**REAL** — Shared Q: does nuclear power belong in the clean-energy mix? Poles: Nuclear & fusion source↔Keep and expand; Distributed solar + storage↔Phase it out (the exit route); Centralized grid↔Keep the fleet, build selectively (roughly). Cross-domain (materials ↔ policy) and substantive — the first Polis link in the list.

### #85. [fast] Spiritual asceticism vs. clinical hygiene ↔ [fores] Asceticism vs. Sanctified Joy
Scores: embed 0.8266 · research-TFIDF 0.2509 · skin-TFIDF 0.0592
A: Should fasting be approached as a transformative moral and spiritual practice, or as a neutral physiological tool like sleep or exercise?
B: Is God drawn nearer through bodily renunciation or through joyful celebration of creation's gifts?
**REAL** — Shared Q: is abstention a sacred practice or a secular one? Poles: Contemplative Soul-Shaping↔Fasting & Restraint; Secular Biological Maintenance↔Feasting & Gratitude (the rival locus of the good). Cf. #58.

### #86. [matter] Baseload ↔ [tech] Grid & Resilience Strategy
Scores: embed 0.8264 · research-TFIDF 0.2428 · skin-TFIDF 0.218
A: Should clean energy rely on centralized high-density nuclear/fusion or distributed solid-state solar/storage?
B: Should critical power, compute, and food networks maximize centralized efficiency or local redundancy?
**REAL** — Shared Q: centralised efficiency or distributed resilience for critical networks? Poles: Centralized grid↔Centralized Mega-Scale; Distributed solar + storage↔Distributed Micro-Resilience. (Matter 'Baseload' also links at #84.)

### #87. [nous] Free will ↔ [quanta] Determinism
Scores: embed 0.8264 · research-TFIDF 0.1134 · skin-TFIDF 0.1636
A: Is free will real — and if so, does it need quantum randomness, or just the right kind of physical process?
B: Is the universe deterministic or intrinsically random?
**REAL** — Shared Q: does freedom need real indeterminacy? Poles: Real, grounded in indeterminacy↔Irreducible Randomness; Compatible with determinism↔Strict / Mostly deterministic; An illusion↔Strict Determinism's consequence. The determinism question applied to agency.

### #88. [praxi] Intractable Posteriors: MCMC vs. Variational/Laplace vs. Simulation-Based Inference ↔ [simul] High-Dimensional Sampling: Hamiltonian MCMC vs. Sequential & Nested Sampling
Scores: embed 0.8262 · research-TFIDF 0.2335 · skin-TFIDF 0.1645
A: When an exact analytical posterior is intractable, which computational inference strategy do you trust?
B: Which stochastic sampling family do you reach for first in high-dimensional inference and statistical physics?
**REAL** — Shared Q: which sampling family do you trust for intractable posteriors? Hamiltonian MC appears as the anchor pole in both. A twin — the most specialised pair in the list, and a true one.

### #89. [experi] Machine learning ↔ [simul] Simulation Trust
Scores: embed 0.8261 · research-TFIDF 0.1292 · skin-TFIDF 0.13
A: Do you trust the machine learning, or verify everything it says?
B: How much inherent trust do you place in simulation results?
**REAL** — Trust cluster (cf. #27): Trust↔Bold Simulation Confidence; Selective verification↔Calibrated trust; Verify↔Permanent Self-Skepticism. The object differs (ML models vs simulations); the calibration question is the same.

### #90. [fast] Duty vs. chosen discipline ↔ [fores] Fasting
Scores: embed 0.8258 · research-TFIDF 0.5601 · skin-TFIDF 0.2005
A: Is fasting something owed, or something chosen?
B: Are there prescribed communal fasts, or is fasting a voluntary private discipline?
**REAL** — Shared Q: is fasting owed or chosen? Poles: Commanded Observance↔Prescribed communal fasts; Chosen Discipline↔Fasting is voluntary and private. The Fast↔Fores pair where the questions genuinely coincide — contrast #44/#45.

### #91. [praxi] Approach ↔ [simul] Computational experiment
Scores: embed 0.8257 · research-TFIDF 0.1172 · skin-TFIDF 0.0725
A: Do you trust simulations or theory?
B: Is a simulation a real experiment, or is "experiment" just a metaphor for a calculation?
**REAL** — Shared Q: what is a simulation, epistemically — an experiment, a calculation, or an arbiter between theories? Poles: Simulation↔Real; Each arbitrates the other↔Quasi-experiment; Theory↔Metaphor (the demotion both resist). Partial but genuine.

### #94. [experi] Statistical Inference Paradigm in Experimental Physics ↔ [praxi] Statistics
Scores: embed 0.825 · research-TFIDF 0.2997 · skin-TFIDF 0.1186
A: When quoting limits, discoveries, and nuisance-parameter uncertainties, which statistical machinery gives the most honest report of what the detector actually measured?
B: How do you formulate probabilities in your models?
**REAL** — Shared Q: Bayesian or frequentist — which machinery honestly reports what was measured? Poles: Bayesian Posteriors & Priors↔Bayesian Updating; Frequentist Profile Likelihood & CLs↔Frequentist / Objective Likelihood; Feldman-Cousins↔Pragmatic Pluralism / Pure Likelihood (the unification attempts). A twin.

### #99. [philos] The Consciousness Spectrum ↔ [simul] Can a simulated mind be conscious?
Scores: embed 0.8238 · research-TFIDF 0.132 · skin-TFIDF 0.0
A: What is consciousness, and where does it come from?
B: If a mind runs on a computer, is it really conscious, or only a clever imitation?
**REAL** — Shared Q: does computation suffice for consciousness? Poles: Computational Functionalism↔Yes, computation suffices; Biological Emergence↔No, minds need more than computation; Philos adds Illusionism / Panpsychism / Cosmopsychism around the same axis.

### #100. [praxi] The Inverse Problem ↔ [simul] Forward Exploration vs. Adjoint Inverse Design
Scores: embed 0.8238 · research-TFIDF 0.1312 · skin-TFIDF 0.1584
A: Where does your work live on the simulation-inversion spectrum?
B: Is a flagship simulator built primarily for forward physical exploration, outer-loop ensemble UQ, or end-to-end adjoint inverse design?
**REAL** — Shared Q: does your work run forward from causes or backward from goals? Poles: Forward Simulation↔Forward High-Fidelity Physical Exploration; Inverse Problem & Parameter Identification↔End-to-End Adjoint & Differentiable Inverse Design; the assimilation/UQ middles correspond. A twin.

### #101. [nous] Free will ↔ [simul] Determinism underneath
Scores: embed 0.8172 · research-TFIDF 0.1732 · skin-TFIDF 0.3031
A: Is free will real — and if so, does it need quantum randomness, or just the right kind of physical process?
B: Is nature at bottom a fixed rule, with quantum randomness only how it looks, or is randomness real?
**REAL** — Free-will cluster (cf. #87) via the Simul node: Compatible with determinism↔Fully deterministic underneath; Real, grounded in indeterminacy↔Random at bottom.

### #102. [experi] Machine learning ↔ [theori] Intuition
Scores: embed 0.814 · research-TFIDF 0.0933 · skin-TFIDF 0.3471
A: Do you trust the machine learning, or verify everything it says?
B: Do you trust mathematical intuition?
**REAL** — Shared Q: how much unverified pattern-recognition may you act on? Poles 1:1 — Trust↔Trust; Selective verification↔Trust, but verify; Verify↔Distrust. The object differs (ML classifier vs mathematical intuition); the trust structure is identical, and holders of one would recognise the other's dilemma. Contrast #114, where the same pole labels are a trap.

### #104. [quanta] Beauty ↔ [theori] Beauty
Scores: embed 0.8047 · research-TFIDF 0.203 · skin-TFIDF 0.3633 · same-name
A: Should beauty or falsifiability guide theoretical physics?
B: Is beauty in math a guide to truth, or just a pleasure?
**REAL** — Shared Q: is beauty a guide to truth in theory choice? Dirac is the cited witness in BOTH research texts. Poles: Aesthetic & Structural Beauty (Dirac)↔Essential / Beauty as a clue; Strict Falsifiability (Popper)↔Incidental (the demotion of beauty). The beauty cluster's genuine member — contrast #62 and #82.

### #105. [simul] Black box ↔ [theori] Intuition
Scores: embed 0.8026 · research-TFIDF 0.0624 · skin-TFIDF 0.3917
A: Do you trust the solver, or do you verify it first?
B: Do you trust mathematical intuition?
**REAL** — Trust cluster (cf. #102): Trust↔Trust; Verify the load-bearing parts↔Trust, but verify; Verify↔Distrust. Opaque solver, opaque intuition — same calibration question.

### #106. [chem] Chemistry's purpose ↔ [praxi] Purpose
Scores: embed 0.7996 · research-TFIDF 0.2486 · skin-TFIDF 0.3098
A: Do you do chemistry to understand, or to make?
B: The skin-defining divide — where do you stand, from the applied side?
**REAL** — Purpose family in chemistry dress (cf. #1): Pure↔Pure; Use-inspired↔Use-inspired; Applied↔Applied — identical poles, field-specific stakes (understand vs make).

### #108. [quanta] Mathematics ↔ [theori] Can mathematics be revised?
Scores: embed 0.7942 · research-TFIDF 0.2218 · skin-TFIDF 0.3127
A: Is mathematics discovered or invented?
B: Can we change mathematics, or do we only discover it?
**REAL** — Shared Q: could mathematics be otherwise? Revisability is discovered/invented operationalised. Poles: Discovered↔Not revisable (discovered); Invented↔Revisable (conventions); Invented, then discovered↔Revisable in form, not structure.

### #115. [fores] One God or many gods ↔ [philos] God and the supernatural
Scores: embed 0.7589 · research-TFIDF 0.0967 · skin-TFIDF 0.346
A: Is there one God, or many?
B: Does God exist — and if so, what kind of God?
**REAL** — Containment link: Philos asks whether God exists and what kind; Fores asks the one-or-many sub-question inside it. Poles: One God↔Theist; Many gods↔nearest is Pantheist (partial — Philos has no polytheist pole). Genuine but partial.

## SHALLOW — related, but not the same question (39)

### #4. [chem] Working style ↔ [quanta] Working style
Scores: embed 0.905 · research-TFIDF 0.3037 · skin-TFIDF 0.6716 · same-name
**SHALLOW** — Same alone-or-together template every field skin carries; the correspondence is real but generic — a link that teaches nothing either room doesn't already know.

### #5. [praxi] Social Working Style ↔ [quanta] Working style
Scores: embed 0.8962 · research-TFIDF 0.4009 · skin-TFIDF 0.5636
**SHALLOW** — Working-style template again (cf. #4); pole order differs, question doesn't change.

### #8. [simul] Breadth ↔ [voca] Breadth
Scores: embed 0.8901 · research-TFIDF 0.2782 · skin-TFIDF 0.7713 · same-name
**SHALLOW** — Specialist/generalist career-shape template; Voca's 'Unformed' pole has no counterpart. Generic.

### #11. [quanta] Working style ↔ [voca] Working style
Scores: embed 0.8859 · research-TFIDF 0.1701 · skin-TFIDF 0.3561 · same-name
**SHALLOW** — Working-style template (cf. #4).

### #13. [chem] Academic life ↔ [theori] Academic life
Scores: embed 0.8806 · research-TFIDF 0.4033 · skin-TFIDF 0.8104 · same-name
**SHALLOW** — Teaching-vs-research allocation template; a twin, but of the life-of-the-field filler class.

### #15. [praxi] Breadth ↔ [simul] Breadth
Scores: embed 0.878 · research-TFIDF 0.2567 · skin-TFIDF 0.1739 · same-name
**SHALLOW** — Breadth template (cf. #8).

### #16. [praxi] Social Working Style ↔ [voca] Working style
Scores: embed 0.8771 · research-TFIDF 0.2683 · skin-TFIDF 0.4115
**SHALLOW** — Working-style template (cf. #4).

### #18. [chem] Working style ↔ [voca] Working style
Scores: embed 0.8706 · research-TFIDF 0.2223 · skin-TFIDF 0.5977 · same-name
**SHALLOW** — Working-style template (cf. #4).

### #22. [praxi] Breadth ↔ [voca] Breadth
Scores: embed 0.8595 · research-TFIDF 0.258 · skin-TFIDF 0.1742 · same-name
**SHALLOW** — Breadth template (cf. #8).

### #24. [praxi] Approach ↔ [simul] Purpose
Scores: embed 0.8553 · research-TFIDF 0.106 · skin-TFIDF 0.0
**SHALLOW** — Adjacent but different questions: which arbiter to trust (simulation vs theory) vs what a simulation is for (discovery vs verification).

### #37. [fast] Does a fast without prayer count? ↔ [fores] Scope of Salvation
Scores: embed 0.841 · research-TFIDF 0.3063 · skin-TFIDF 0.0
**SHALLOW** — Both concern religious standing, but the questions differ: whether an act counts without its companion act vs what ultimately happens to outsiders. Domain-mates, not a shared question.

### #38. [fast] Does a fast without prayer count? ↔ [fores] Assurance and perseverance
Scores: embed 0.8404 · research-TFIDF 0.3388 · skin-TFIDF 0.0
**SHALLOW** — Validity of a practice vs security of salvation — adjacent soteriology, different questions.

### #39. [chem] Working style ↔ [praxi] Social Working Style
Scores: embed 0.8401 · research-TFIDF 0.3315 · skin-TFIDF 0.6884
**SHALLOW** — Working-style template (cf. #4).

### #40. [fast] Does a fast without prayer count? ↔ [fores] Prayer
Scores: embed 0.84 · research-TFIDF 0.3425 · skin-TFIDF 0.0949
**SHALLOW** — Prayer appears in both, doing different work: as the fast's required companion vs as a practice whose form is in question.

### #41. [matter] Sector ↔ [praxi] Habitat
Scores: embed 0.8399 · research-TFIDF 0.3052 · skin-TFIDF 0.396
**SHALLOW** — Industry-vs-academia career-location template; same shape as the working-style class.

### #43. [experi] Anomaly reaction ↔ [simul] Looking for glitches
Scores: embed 0.839 · research-TFIDF 0.0722 · skin-TFIDF 0.0209
**SHALLOW** — A real thematic kinship (anomaly: artifact or discovery?) but the questions differ — posture toward experimental discrepancies vs whether to hunt simulation seams. The poles don't map; 'hunt for artifacts' is nearly the opposite of 'assume loose cable'.

### #44. [fast] Dry fasting ↔ [fores] Fasting
Scores: embed 0.8386 · research-TFIDF 0.4813 · skin-TFIDF 0.0971
**SHALLOW** — Same domain (fasting practice), different questions: water abstention's validity vs communal prescription. Contrast #6, where the questions genuinely coincide.

### #45. [fast] Fasting for others ↔ [fores] Fasting
Scores: embed 0.8383 · research-TFIDF 0.3196 · skin-TFIDF 0.0692
**SHALLOW** — Vicarious fasting vs communal prescription — domain-mates, different questions.

### #46. [fast] Does a fast without prayer count? ↔ [fores] Entire sanctification
Scores: embed 0.838 · research-TFIDF 0.3521 · skin-TFIDF 0.0
**SHALLOW** — Completeness vocabulary in both ('does it count' / 'entirely holy'), no shared question.

### #53. [bio] Origin of life ↔ [chem] Origins of Life Paradigm
Scores: embed 0.8341 · research-TFIDF 0.1612 · skin-TFIDF 0.0904
**SHALLOW** — Related but different questions: Bio asks HOW LIKELY life is (inevitable / panspermia / rare); Chem asks WHICH mechanism (RNA-world / metabolism-first / lipid). Probability vs mechanism.

### #55. [quanta] Role of Paradoxes & Thought Experiments ↔ [simul] Looking for glitches
Scores: embed 0.8337 · research-TFIDF 0.0522 · skin-TFIDF 0.0453
**SHALLOW** — Both prize anomalies and puzzles, but the questions differ: whether paradoxes drive revolutions vs whether to hunt for simulation artifacts. Kin to #43's cluster, not the same question.

### #56. [fast] Does a fast without prayer count? ↔ [fores] Apostasy and leaving the faith
Scores: embed 0.8329 · research-TFIDF 0.3599 · skin-TFIDF 0.0
**SHALLOW** — Membership/validity register in both; the questions (does a fast count / what happens to one who leaves) are unrelated.

### #57. [experi] Generalist Experimentalist vs. Hyper-Specialist ↔ [simul] Breadth
Scores: embed 0.8329 · research-TFIDF 0.1808 · skin-TFIDF 0.2392
**SHALLOW** — Breadth template in concrete dress (cf. #8): Experi's full-stack version is richer, but it is the same career-shape question every field skin asks itself.

### #62. [praxi] Applied Mathematical Aesthetic Profile ↔ [theori] Beauty
Scores: embed 0.8322 · research-TFIDF 0.1395 · skin-TFIDF 0.0
**SHALLOW** — Both about mathematical beauty, different questions: Praxi asks WHAT is beautiful (which virtue); Theori asks whether beauty GUIDES TO TRUTH. See the beauty cluster note at #104.

### #64. [fast] Primary purpose ↔ [fores] Scope of Salvation
Scores: embed 0.8317 · research-TFIDF 0.2688 · skin-TFIDF 0.0
**SHALLOW** — Purpose of abstention vs fate of outsiders — no shared question (cf. #37).

### #70. [philos] Theories of Truth ↔ [theori] How do we know mathematical truths?
Scores: embed 0.8297 · research-TFIDF 0.0471 · skin-TFIDF 0.1265
**SHALLOW** — Adjacent, distinct: what truth IS (metaphysics — correspondence/coherence/…) vs how mathematical truth is KNOWN (intuition/proof/…). Ontology vs epistemology.

### #71. [experi] Sample & Target Preparation Ownership ↔ [matter] Materials Synthesis vs. Operando Characterization
Scores: embed 0.8292 · research-TFIDF 0.1734 · skin-TFIDF 0.0184
**SHALLOW** — Same workflow neighbourhood (samples and measurement), different questions: WHO should fabricate samples vs WHETHER progress comes from synthesis or live characterisation.

### #80. [fast] Does a fast without prayer count? ↔ [fores] The Great Apostasy and restoration
Scores: embed 0.8275 · research-TFIDF 0.2629 · skin-TFIDF 0.0
**SHALLOW** — Validity/continuity register; the questions (a fast's completeness vs the early church's continuity) share nothing but church vocabulary.

### #82. [aesth] Objectivity of Beauty ↔ [theori] Beauty
Scores: embed 0.8272 · research-TFIDF 0.1023 · skin-TFIDF 0.0967
**SHALLOW** — Beauty cluster: Aesth asks whether aesthetic disagreement can have a RIGHT ANSWER (realism about beauty); Theori asks whether beauty is EVIDENCE of truth. Different questions — cf. #62, and contrast #104 where the questions coincide.

### #83. [experi] Authorship ↔ [theori] Authorship & Credit in Collaboration
Scores: embed 0.8271 · research-TFIDF 0.1417 · skin-TFIDF 0.1896
**SHALLOW** — A title match that isn't a question match: Experi's 'Authorship' is about collaboration SCALE (mega vs small team); Theori's is about credit RECORDING. The true mate for Theori's topic is #32.

### #92. [matter] Identity ↔ [simul] Role
Scores: embed 0.8253 · research-TFIDF 0.2433 · skin-TFIDF 0.4326
**SHALLOW** — Professional-identity template (physicist vs engineer self-image) — the career-filler class, cf. #41.

### #93. [fast] Primary purpose ↔ [fores] Creed vs. Deed
Scores: embed 0.8252 · research-TFIDF 0.297 · skin-TFIDF 0.079
**SHALLOW** — Devotion/obedience vocabulary in both; the questions (abstention's purpose vs belief-vs-practice primacy) differ.

### #95. [lingua] Animal & AI language ↔ [nous] Large Language Models
Scores: embed 0.8249 · research-TFIDF 0.1111 · skin-TFIDF 0.1466
**SHALLOW** — Both concern machine and animal minds, but the questions differ: how sharply human language stands apart (continuity) vs what happens inside a transformer (understanding). Lingua's 'Genuine Understanding in LLMs' pole touches Nous's question without the topics coinciding.

### #96. [fast] Does a fast without prayer count? ↔ [fores] The Lord's Day
Scores: embed 0.8248 · research-TFIDF 0.3259 · skin-TFIDF 0.0
**SHALLOW** — Observance-strictness register; a fast's validity vs Sunday's keeping are different questions. The seventh pairing this one Fast topic receives — see the hub note in the analysis.

### #98. [fast] Primary purpose ↔ [fores] Entire sanctification
Scores: embed 0.824 · research-TFIDF 0.0 · skin-TFIDF 0.0
**SHALLOW** — Abstention's purpose vs holiness's completeness — thematic neighbours, different questions.

### #103. [fast] Primary purpose ↔ [fores] Fasting
Scores: embed 0.81 · research-TFIDF 0.4994 · skin-TFIDF 0.1351
**SHALLOW** — Purpose vs prescription — Fores's question here is #90's mate, not this one's.

### #107. [fast] Duty vs. chosen discipline ↔ [fores] Asceticism vs. Sanctified Joy
Scores: embed 0.795 · research-TFIDF 0.4518 · skin-TFIDF 0.0454
**SHALLOW** — Owed-vs-chosen vs renunciation-vs-feasting — adjacent Fast↔Fores domain-mates, different questions.

### #116. [chem] Dissemination ↔ [theori] Output
Scores: embed 0.7589 · research-TFIDF 0.1318 · skin-TFIDF 0.3343
**SHALLOW** — Both about publishing, on different axes: openness vs patent (Chem) and speed vs polish (Theori). Chem Dissemination's true mate is #19.

### #125. [tech] Tradeoff ↔ [voca] Freedom
Scores: embed 0.7159 · research-TFIDF 0.0577 · skin-TFIDF 0.3086
**SHALLOW** — A structural rhyme: both weigh freedom against constraint (Safety↔Direction; Freedom↔Autonomy), but the questions are domain-bound — surveillance policy vs workplace autonomy. More than a pun, less than a shared question.

## PUN — lexical or structural accident (22)

### #48. [bio] Life's probability ↔ [fast] The evidence question
Scores: embed 0.8379 · research-TFIDF 0.0 · skin-TFIDF 0.0
**PUN** — Only the epistemic-confidence register matches ('how likely / how strong is the case'); abiogenesis probability and fasting's clinical evidence share no question and no domain.

### #66. [aesth] Song focus ↔ [sex] Music
Scores: embed 0.8314 · research-TFIDF 0.061 · skin-TFIDF 0.1996
**PUN** — 'Music' the listening question (lyrics vs sound) vs music's role in a sexual scene — and the Sex topic has no question or poles in the JSON at all. Word match only.

### #97. [fast] Does a fast without prayer count? ↔ [fores] Purgatory
Scores: embed 0.8241 · research-TFIDF 0.3384 · skin-TFIDF 0.0
**PUN** — Purification/completeness register only; a fast's validity and post-mortem purification share no question. Eighth pairing for this Fast hub topic.

### #109. [sex] Acts of service ↔ [voca] Service
Scores: embed 0.778 · research-TFIDF 0.0607 · skin-TFIDF 0.3457
**PUN** — 'Service' as an erotic practice vs 'who is the work for' as a vocational orientation. The word is the whole link.

### #110. [sex] Group service ↔ [voca] Service
Scores: embed 0.7772 · research-TFIDF 0.0659 · skin-TFIDF 0.3501
**PUN** — Same trap as #109.

### #111. [fast] Fasting for others ↔ [fores] Exaltation
Scores: embed 0.769 · research-TFIDF 0.4497 · skin-TFIDF 0.0
**PUN** — Vicarious fasting vs becoming gods — religious vocabulary, no shared question. A research-TF-IDF artifact.

### #112. [sex] French Maids ↔ [voca] Service
Scores: embed 0.7627 · research-TFIDF 0.0733 · skin-TFIDF 0.3192
**PUN** — Maid-service erotica vs vocational service (#109's trap again).

### #113. [fast] Fasting for others ↔ [fores] Clerical celibacy
Scores: embed 0.7617 · research-TFIDF 0.4545 · skin-TFIDF 0.0
**PUN** — Two religious-practice rules with nothing else in common.

### #114. [tech] Big Tech trust ↔ [theori] Intuition
Scores: embed 0.7612 · research-TFIDF 0.0618 · skin-TFIDF 0.3107
**PUN** — The pole-label trap in pure form: Trust / … / Distrust on both sides, but institutional trust in data companies is not epistemic trust in intuition. Identical labels, unrelated questions — contrast #102/#105, where the structure genuinely transfers.

### #117. [fast] Fasting for others ↔ [fores] One God or many gods
Scores: embed 0.7439 · research-TFIDF 0.4561 · skin-TFIDF 0.0
**PUN** — No relation beyond the religious corpus — a research-TF-IDF artifact.

### #118. [lingua] Texting & writing ↔ [sex] Writing Erotica
Scores: embed 0.7435 · research-TFIDF 0.0607 · skin-TFIDF 0.3255
**PUN** — Writing as a medium's evolution vs writing as an erotic practice. Word match.

### #119. [fast] Does a fast without prayer count? ↔ [fores] Circumcision
Scores: embed 0.7424 · research-TFIDF 0.4669 · skin-TFIDF 0.0
**PUN** — Religious-requirement register only. Ninth pairing for this Fast hub topic.

### #120. [nous] Meaning is something selves do ↔ [philos] Meaning & Reference
Scores: embed 0.7325 · research-TFIDF 0.0744 · skin-TFIDF 0.3171
**PUN** — The classic pun: 'meaning' as a life's significance (Nous) vs 'meaning' as semantic content (Philos, philosophy of language). Same word, different concept — and Philos 'Meaning of a life' (#59) shows the true mate for the Nous topic.

### #121. [dance] Dancing with strangers ↔ [sex] Strangers fantasy
Scores: embed 0.7291 · research-TFIDF 0.0509 · skin-TFIDF 0.3058
**PUN** — Strangers as dance-floor partners vs strangers as erotic fantasy. Both are affinity topics; the word is the link.

### #122. [chem] Lab method ↔ [sex] Machines
Scores: embed 0.7253 · research-TFIDF 0.0607 · skin-TFIDF 0.3463
**PUN** — Bench automation vs sex machines. The word 'machines', nothing else.

### #123. [bio] What is a biological function? ↔ [fast] Sleep and the fast
Scores: embed 0.7237 · research-TFIDF 0.4463 · skin-TFIDF 0.1044
**PUN** — Biological function (selected-effect vs role) vs sleep disruption's status in a fast. No shared question; TF-IDF matched incidental phrasing.

### #124. [fast] Fasting beyond food ↔ [sex] Nourishment
Scores: embed 0.7222 · research-TFIDF 0.0996 · skin-TFIDF 0.3421
**PUN** — Abstinence from food vs erotic feeding — food vocabulary, opposite valences.

### #126. [bio] The Fermi question ↔ [sex] Quiet decompression
Scores: embed 0.7136 · research-TFIDF 0.077 · skin-TFIDF 0.3406
**PUN** — Textbook pun: the cosmos's silence (Fermi) vs aftercare quiet. One word — 'quiet' — carries the whole match.

### #127. [fast] Sleep and the fast ↔ [fores] One God or many gods
Scores: embed 0.706 · research-TFIDF 0.4357 · skin-TFIDF 0.0
**PUN** — Sleep in a fast vs the number of gods. Research-TF-IDF noise.

### #128. [fores] Eternal marriage ↔ [quest] Character death
Scores: embed 0.7057 · research-TFIDF 0.0996 · skin-TFIDF 0.3354
**PUN** — A thematic rhyme (what survives death) that neither topic's holders would recognise as their question: sealed marriage vs character death in games.

### #129. [fast] Fasting for others ↔ [fores] Circumcision
Scores: embed 0.6867 · research-TFIDF 0.4632 · skin-TFIDF 0.0
**PUN** — Practice-rule register only (cf. #113).

### #130. [fast] Sleep and the fast ↔ [fores] Circumcision
Scores: embed 0.6805 · research-TFIDF 0.4354 · skin-TFIDF 0.0
**PUN** — No relation. Research-TF-IDF noise at the bottom of the pool.
