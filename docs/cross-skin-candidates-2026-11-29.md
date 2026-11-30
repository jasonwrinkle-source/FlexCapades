# Cross-skin candidate links — crude probe (TF-IDF cosine, word overlap only)

Draft — 2026-11-29. Uncommitted; for Jason's calibration skim, not a shipped atlas.

Corpus: 1687 topics across 22 skins (`app/data/skins/*.json`, the synced copies). Text per topic = name + question + pole labels + hovertip issue + hovertip pole texts. Similarity = TF-IDF cosine, cross-skin pairs only; terms appearing in >60 topics skipped. No embeddings, no LLM rerank yet — this is the dumb version, so expect same-word twins and puns mixed in with the real links. That mixing is the point of the calibration pass: the rerank + human review exist to weed it out.

Scored cross-skin pairs: 143885. Top score 0.798.

## Spot-check: the examples from the chat probe

- Fores “Grace” ↔ Dharma “Self-Power vs. Other-Power”: rank #866 of 143885
- Theori “One true mathematics or many?” ↔ Fores “One God or many gods”: rank #52 of 143885
- Fores “The canon” ↔ Aesth “Taste authority”: rank #160 of 143885
- Simul “Black box” ↔ Experi “Machine learning”: rank #20 of 143885
- Tech “Transhumanism” ↔ Aesth “Enhancement”: rank #195 of 143885
- Philos “Meaning of a life” ↔ Nous “Meaning is something selves do”: rank #38 of 143885

## Top 20 — the calibration set

Skim these 20 first (~30 min at 1–2 min each). For each, decide: real link (same underlying disagreement, different domain), shallow (parallel 'life of the field' categories), or pun (same word, unrelated concepts). The standard you settle here governs the rerank.

### 1. Quantacapades “Mathematics” ↔ Theoricapades “Mathematics” — 0.798 — SAME-NAME TWIN
- Quantacapades `xqa0028`: Is mathematics discovered or invented?
  Poles: Discovered; Invented, then discovered; Invented
- Theoricapades `xth0004`: Is math discovered or invented?
  Poles: Discovered; Invented, then discovered; Invented
- Shared terms: discovered, invented, mathematics, math, consequences, invent

### 2. Praxicapades “Purpose” ↔ Theoricapades “Purpose” — 0.653 — SAME-NAME TWIN
- Praxicapades `xpr0011`: The skin-defining divide — where do you stand, from the applied side?
  Poles: Pure; Use-inspired; Applied
- Theoricapades `xth0016`: The skin-defining divide — where do you stand?
  Poles: Pure; Use-Inspired Basic Research (Pasteur's Quadrant); Applied
- Shared terms: skin-defining, use-inspired, divide, applied, stand, pure

### 3. Praxicapades “Social Working Style” ↔ Quantacapades “Working style” — 0.583
- Praxicapades `xpr0023`: Do you work with domain experts or alone?
  Poles: Collaboration; Solo stretches in a team; Solitude
- Quantacapades `xqa0030`: Do you think alone or together?
  Poles: Solitude; Solo stretches in a team; Collaboration
- Shared terms: stretches, solo, team, solitude, collaboration, alone

### 4. Chemcapades “Working style” ↔ Quantacapades “Working style” — 0.514 — SAME-NAME TWIN
- Chemcapades `xch0034`: Do you work alone or together?
  Poles: Solitude; Solo within a team; Collaboration
- Quantacapades `xqa0030`: Do you think alone or together?
  Poles: Solitude; Solo stretches in a team; Collaboration
- Shared terms: solo, team, solitude, together, collaboration, alone

### 5. Simulcapades “Continuity” ↔ Theoricapades “Continuity” — 0.467 — SAME-NAME TWIN
- Simulcapades `xsi0010`: Is the world continuous or discrete — and does your simulation treat it that way?
  Poles: Continuum; Continuum from discrete; Discrete
- Theoricapades `xth0015`: Do you live in the discrete world or the continuous one?
  Poles: Discrete; Continuous
- Shared terms: discrete, continuous, world, graphs, continuity

### 6. Chemcapades “Academic life” ↔ Theoricapades “Academic life” — 0.456 — SAME-NAME TWIN
- Chemcapades `xch0033`: Do you value teaching, research, or both equally?
  Poles: Teaching-First; Teacher-Scholar; Research-First
- Theoricapades `xth0031`: Do you value teaching or research more?
  Poles: Teaching; Research-led teaching; Research
- Shared terms: teaching, research, value, pushing, passing, academic

### 7. Philoscapades “The Metaphysics of Time” ↔ Quantacapades “Time” — 0.440
- Philoscapades `xph0007`: What exists in time — only now, or past and future too?
  Poles: Presentism; Growing Block; Eternalism
- Quantacapades `xqa0018`: Does time flow, or is reality an unchanging 4D block?
  Poles: Block Universe / Eternalism; Growing Block; Emergent Thermodynamic Time; Presentism / Dynamic Time
- Shared terms: block, time, presentism, eternalism, growing

### 8. Chemcapades “Working style” ↔ Praxicapades “Social Working Style” — 0.426
- Chemcapades `xch0034`: Do you work alone or together?
  Poles: Solitude; Solo within a team; Collaboration
- Praxicapades `xpr0023`: Do you work with domain experts or alone?
  Poles: Collaboration; Solo stretches in a team; Solitude
- Shared terms: team, solo, solitude, collaboration, alone, style

### 9. Chemcapades “Chemistry's purpose” ↔ Theoricapades “Purpose” — 0.424
- Chemcapades `xch0019`: Do you do chemistry to understand, or to make?
  Poles: Pure; Use-inspired; Applied
- Theoricapades `xth0016`: The skin-defining divide — where do you stand?
  Poles: Pure; Use-Inspired Basic Research (Pasteur's Quadrant); Applied
- Shared terms: use-inspired, quadrant, pasteur's, applied, pure, uses

### 10. Simulcapades “Breadth” ↔ Vocapades “Breadth” — 0.423 — SAME-NAME TWIN
- Simulcapades `xsi0027`: Are you a specialist in one method or a generalist across many?
  Poles: Specialist; T-shaped; Generalist
- Vocapades `xvo0006`: Are you a generalist or a specialist?
  Poles: Polymath / Generalist; Unformed; Deep Specialist
- Shared terms: generalist, specialist, breadth, depth

### 11. Praxicapades “Social Working Style” ↔ Vocapades “Working style” — 0.419
- Praxicapades `xpr0023`: Do you work with domain experts or alone?
  Poles: Collaboration; Solo stretches in a team; Solitude
- Vocapades `xvo0008`: Do you work best alone, or with others?
  Poles: Solo / Independent; Mixed; Team / Collaborative
- Shared terms: team, solo, alone, collaborative, style, working

### 12. Praxicapades “The Computational Architecture Quartet” ↔ Simulcapades “Computational Methods” — 0.416
- Praxicapades `xpr0006`: Which computational architecture is your native weapon?
  Poles: Grid & Mesh PDE Solvers; Particle & Monte Carlo Methods; Discrete Networks & Agent Simulators; Neural Operators & AI Surrogates
- Simulcapades `xsi0007`: Which computational physics methodology is your primary weapon?
  Poles: Electronic Structure & Ab Initio Quantum; Classical & Molecular Dynamics (MD); Mesh & Continuum Solvers; Statistical & Stochastic Monte Carlo; Discrete-Event & Agent-Based
- Shared terms: computational, weapon, mesh, monte, carlo, methods

### 13. Praxicapades “Models” ↔ Theoricapades “Continuity” — 0.416
- Praxicapades `xpr0003`: Do you model with continuous flows or discrete systems?
  Poles: Continuous; Hybrid models; Discrete
- Theoricapades `xth0015`: Do you live in the discrete world or the continuous one?
  Poles: Discrete; Continuous
- Shared terms: discrete, continuous, world

### 14. Mattercapades “Sector” ↔ Praxicapades “Habitat” — 0.413
- Mattercapades `xma0026`: Do you do applied physics in industry or in academia?
  Poles: Industry; Straddling both; Academia
- Praxicapades `xpr0022`: Where do you deploy your applied mathematics?
  Poles: Industry, National Labs & Tech Giants; Between lab and campus; University Academia
- Shared terms: industry, academia, straddling, applied, university, career

### 15. Praxicapades “Predictability” ↔ Simulcapades “Predictability” — 0.392 — SAME-NAME TWIN
- Praxicapades `xpr0002`: Is the world predictable or random?
  Poles: Deterministic; Laws with noise; Stochastic
- Simulcapades `xsi0011`: Is your simulation a clockwork or a dice roll?
  Poles: Deterministic; Laws with noise; Stochastic
- Shared terms: deterministic, stochastic, noise, laws, predictability, detail

### 16. Chemcapades “Chemistry's purpose” ↔ Praxicapades “Purpose” — 0.375
- Chemcapades `xch0019`: Do you do chemistry to understand, or to make?
  Poles: Pure; Use-inspired; Applied
- Praxicapades `xpr0011`: The skin-defining divide — where do you stand, from the applied side?
  Poles: Pure; Use-inspired; Applied
- Shared terms: use-inspired, applied, pure, sake, chosen, questions

### 17. Quantacapades “Working style” ↔ Vocapades “Working style” — 0.375 — SAME-NAME TWIN
- Quantacapades `xqa0030`: Do you think alone or together?
  Poles: Solitude; Solo stretches in a team; Collaboration
- Vocapades `xvo0008`: Do you work best alone, or with others?
  Poles: Solo / Independent; Mixed; Team / Collaborative
- Shared terms: solo, team, alone, collaborative, style, working

### 18. Quantacapades “Information” ↔ Simulcapades “Is the universe a computation?” — 0.355
- Quantacapades `xqa0020`: Is information the stuff of reality, or just a way of describing it?
  Poles: Fundamental ("It from Bit"); Information as structure; Derived
- Simulcapades `xsi0031`: Is the universe at bottom a computation made of information, or is physical stuff the real thing?
  Poles: The universe is a computation; A useful description, not the stuff; Matter and fields are fundamental
- Shared terms: stuff, information, fundamental, description, matter

### 19. Chemcapades “Dissemination” ↔ Mattercapades “Intellectual property” — 0.336
- Chemcapades `xch0035`: Do you publish openly, or patent and protect?
  Poles: Publish; Patent, then publish; Patent
- Mattercapades `xma0028`: Should breakthrough applied physics be patented for commercial spin-outs or published openly?
  Poles: Commercial Patents & Spin-Out Startups; Patent, then publish; Open Academic Publishing; Public / National-Lab Stewardship; Venture-Capital Speed
- Shared terms: patent, publish, openly, commercial, protect, knowledge

### 20. Expericapades “Machine learning” ↔ Simulcapades “Black box” — 0.336
- Expericapades `xex0023`: Do you trust the machine learning, or verify everything it says?
  Poles: Trust; Selective verification; Verify
- Simulcapades `xsi0024`: Do you trust the solver, or do you verify it first?
  Poles: Trust; Verify the load-bearing parts; Verify
- Shared terms: verify, trust, box, result, black

## Ranks 21–100 — compact

| Rank | Score | A | B | Shared terms | Flag |
|---:|---:|---|---|---|---|
| 21 | 0.335 | Chemcapades: Working style | Vocapades: Working style | team, solo, alone, style | same-name |
| 22 | 0.318 | Praxicapades: Models | Simulcapades: Continuity | discrete, continuous, world, fields |  |
| 23 | 0.315 | Expericapades: Shift Work | Techcapades: Social Media | hate, tolerate, love |  |
| 24 | 0.312 | Quantacapades: Mathematical Rigor in Quantum Field Theory | Theoricapades: Proof | rigor, intuition, mathematical |  |
| 25 | 0.309 | Quantacapades: Determinism | Simulcapades: Determinism underneath | deterministic, randomness, random, determinism |  |
| 26 | 0.303 | Fastcapades: Retreat vs. communal fasting | Forescapades: Fasting | communal, fasting, discipline, lent |  |
| 27 | 0.293 | Simulcapades: Ethics of simulated minds | Techcapades: Moral status of machine minds | owe, mind, anything, duty |  |
| 28 | 0.292 | Fastcapades: Fasting beyond food | Sexcapades: Nourishment | drink, food |  |
| 29 | 0.290 | Forescapades: Eternal marriage | Questcapades: Character death | death, ends |  |
| 30 | 0.286 | Dancecapades: Close embrace | Sexcapades: Missionary | chest |  |
| 31 | 0.283 | Chemcapades: Chemistry's purpose | Mattercapades: Orientation | applied, use-inspired, fundamental, chosen |  |
| 32 | 0.280 | Mattercapades: Orientation | Praxicapades: Purpose | applied, use-inspired, chosen, questions |  |
| 33 | 0.278 | Praxicapades: Values | Theoricapades: Values | beautiful, elegance, values | same-name |
| 34 | 0.278 | Mattercapades: Baseload | Techcapades: Grid & Resilience Strategy | centralized, distributed, solar, storage |  |
| 35 | 0.273 | Aesthcapades: Song focus | Sexcapades: Music | music, carry |  |
| 36 | 0.267 | Praxicapades: Social Working Style | Sexcapades: Solitude | solitude, alone |  |
| 37 | 0.266 | Dancecapades: Dancing with strangers | Sexcapades: Strangers fantasy | strangers |  |
| 38 | 0.266 | Nouscapades: Meaning is something selves do | Philoscapades: Meaning of a life | meaning, made, created |  |
| 39 | 0.257 | Chemcapades: Human Craftsmanship vs. Automated & ML-Driven Labs | Mattercapades: Autonomous Self-Driving Labs vs. Artisanal Synthesis Craft | robotic, automation, craft, bench |  |
| 40 | 0.257 | Praxicapades: The Computational Architecture Quartet | Simulcapades: Solvers | operators, neural, solvers, fvm |  |
| 41 | 0.257 | Forescapades: Discipline and membership | Sexcapades: Discipline | discipline |  |
| 42 | 0.255 | Quantacapades: Working style | Sexcapades: Solitude | solitude, alone |  |
| 43 | 0.254 | Sexcapades: Acts of service | Vocapades: Service | serve, service |  |
| 44 | 0.254 | Questcapades: Superheroes | Sexcapades: Superheroes | superheroes | same-name |
| 45 | 0.254 | Quantacapades: Beauty | Theoricapades: Beauty | beauty, guide, truth | same-name |
| 46 | 0.251 | Dancecapades: Balboa | Sexcapades: Missionary | chest |  |
| 47 | 0.250 | Expericapades: Statistical Inference Paradigm in Experimental Physics | Praxicapades: Statistics | likelihood, frequentist, priors, bayesian |  |
| 48 | 0.249 | Dharmacapades: Liberation in this life or beyond it? | Forescapades: Eternal marriage | death, end, beyond |  |
| 49 | 0.246 | Aesthcapades: Story focus | Questcapades: Playing a character | character, story |  |
| 50 | 0.245 | Quantacapades: Universes | Theoricapades: Set-Theoretic Universe vs. Multiverse | multiverse, universe, universes, many |  |
| 51 | 0.245 | Simulcapades: Black box | Theoricapades: Intuition | verify, trust |  |
| 52 | 0.245 | Forescapades: One God or many gods | Theoricapades: One true mathematics or many? | many |  |
| 53 | 0.243 | Dancecapades: The weekly social | Questcapades: Weekly game night | weekly |  |
| 54 | 0.242 | Expericapades: Machine learning | Theoricapades: Intuition | verify, trust |  |
| 55 | 0.241 | Techcapades: Big Tech trust | Theoricapades: Intuition | trust, distrust |  |
| 56 | 0.240 | Biocapades: Plant signaling | Nouscapades: Plants & Fungal Networks | networks, signaling, fungal, mycorrhizal |  |
| 57 | 0.240 | Chemcapades: Working style | Sexcapades: Solitude | solitude, alone |  |
| 58 | 0.239 | Forescapades: Marriage | Sexcapades: Female humiliation | woman |  |
| 59 | 0.238 | Dancecapades: West Coast Swing | Questcapades: Weird West | west |  |
| 60 | 0.238 | Dancecapades: Asking someone to dance | Sexcapades: Begging | asking |  |
| 61 | 0.237 | Linguacapades: Speech or writing? | Sexcapades: Writing Erotica | writing |  |
| 62 | 0.236 | Linguacapades: Global lingua franca | Poliscapades: English as official language | english, multilingual, language, languages |  |
| 63 | 0.235 | Mattercapades: Identity | Simulcapades: Role | physicist, engineer, view, ships |  |
| 64 | 0.233 | Biocapades: The Fermi question | Sexcapades: Quiet decompression | quiet, silence |  |
| 65 | 0.232 | Aesthcapades: Story focus | Questcapades: Character death | character, story |  |
| 66 | 0.231 | Forescapades: Marriage | Poliscapades: Marriage & Family | marriage |  |
| 67 | 0.230 | Chemcapades: Experimentation | Mattercapades: Autonomous Self-Driving Labs vs. Artisanal Synthesis Craft | self-driving, closed-loop, bench, labs |  |
| 68 | 0.230 | Philoscapades: Logic & Paradox | Theoricapades: Excluded middle | logic, classical, constructive, proof |  |
| 69 | 0.229 | Questcapades: Teaching new players | Theoricapades: Academic life | teaching |  |
| 70 | 0.229 | Fastcapades: Rigid schedule vs. intuitive elasticity | Vocapades: Hours | clock, flexible, fixed, schedule |  |
| 71 | 0.229 | Forescapades: Eternal marriage | Poliscapades: Marriage & Family | marriage |  |
| 72 | 0.228 | Sexcapades: Group service | Vocapades: Service | serve, service |  |
| 73 | 0.228 | Dancecapades: Costume and dress | Vocapades: Work as Identity | part, identity |  |
| 74 | 0.227 | Sexcapades: French Maids | Vocapades: Service | serve |  |
| 75 | 0.227 | Nouscapades: Anthrobots: a third kind of thing | Simulcapades: The Three Pillars: What Is a Simulation? | third, kind |  |
| 76 | 0.225 | Dancecapades: Dancing to live music | Sexcapades: Music | music |  |
| 77 | 0.225 | Aesthcapades: Song focus | Forescapades: Music in worship | music, song |  |
| 78 | 0.222 | Forescapades: Marriage | Sexcapades: Male humiliation | man |  |
| 79 | 0.220 | Forescapades: Religion & State | Poliscapades: Religious liberty | religious, accommodation, separation, strict |  |
| 80 | 0.219 | Praxicapades: Approach | Simulcapades: Simulation Trust | simulation, trust, simulations, computational |  |
| 81 | 0.217 | Philoscapades: Scientific realism | Quantacapades: Theory status | theories, realism, structural, tools |  |
| 82 | 0.217 | Aesthcapades: Story medium | Sexcapades: Cling film | film |  |
| 83 | 0.216 | Quantacapades: Mathematics | Theoricapades: Can mathematics be revised? | discovered, mathematics |  |
| 84 | 0.216 | Sexcapades: Trust | Theoricapades: Intuition | trust |  |
| 85 | 0.212 | Flexcapades: Profiles | Forescapades: One God or many gods | many |  |
| 86 | 0.211 | Dancecapades: West Coast Swing | Questcapades: West Marches | west |  |
| 87 | 0.211 | Aesthcapades: Era | Sexcapades: Edge Play | edge, trust |  |
| 88 | 0.210 | Forescapades: Priesthood and race | Sexcapades: Race play | race |  |
| 89 | 0.210 | Dancecapades: Costume and dress | Sexcapades: Bellydancing | dance, costume |  |
| 90 | 0.209 | Linguacapades: Are there true universals? | Philoscapades: The Ontology of Universals | universals |  |
| 91 | 0.209 | Aesthcapades: Meals | Fastcapades: Cooking for others while fasting | cook, eat |  |
| 92 | 0.209 | Forescapades: Human nature and the Fall | Nouscapades: Beings with no evolutionary past | inherited, nature |  |
| 93 | 0.208 | Forescapades: Marriage | Sexcapades: Female Supremacy | woman |  |
| 94 | 0.208 | Expericapades: Authorship & Credit in Large Collaborations | Theoricapades: Authorship & Credit in Collaboration | credit, authorship, alphabetical, equal |  |
| 95 | 0.207 | Praxicapades: Intractable Posteriors: MCMC vs. Variational/Laplace vs. Simulation-Based Inference | Simulcapades: High-Dimensional Sampling: Hamiltonian MCMC vs. Sequential & Nested Sampling | mcmc, hmc, nuts, inference |  |
| 96 | 0.206 | Chemcapades: Chemistry in the Public Eye | Flexcapades: Privacy | public, sees, see, people |  |
| 97 | 0.206 | Forescapades: Women in religious leadership | Sexcapades: Older Women | women |  |
| 98 | 0.206 | Forescapades: The Torah | Sexcapades: Oral sex | oral |  |
| 99 | 0.206 | Praxicapades: Approach | Simulcapades: The Three Pillars: What Is a Simulation? | simulation, theory |  |
| 100 | 0.205 | Aesthcapades: What counts as art? | Vocapades: Work as Identity | job, something |  |

## Method notes / limits

- Same-word twins (e.g. Theori “Continuity” ↔ Simul “Continuity”) score high by construction; they are flagged, not removed, so the calibration set shows the failure mode honestly.
- Parallel-category matches (Mathematics↔Mathematics, Working style, Academic life) are real links with low discovery value; the rerank should down-weight shared category words.
- Topics with very short texts (thin questions/poles) are under-scored; absence from this list is not evidence of no link.
- Next step if Jason green-lights Stage 0: embeddings + LLM rerank demanding a stated shared question with pole citations, then human review of the top ~100 (est. 2–3 h for ~50–70 approved links).
