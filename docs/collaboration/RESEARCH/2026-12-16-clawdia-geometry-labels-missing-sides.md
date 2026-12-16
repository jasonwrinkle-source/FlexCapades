# Geometry batch preparation record — 2026-12-16 — clawdia

Local preparation only. No pushes, no shared records edited. Parent
serializes. Standing ok for our repos' material (Jason, 2026-12-05) cited.
Base: fresh FlexCapades clone ~/workspace/funnel-retry-2026-12-16/flex,
fetched 2026-12-16, origin/main = HEAD b29208a (batch-5/owner-call
implementation validated). Ruling entry YOBICHE-2026-12-15-GEOMETRY-RULINGS
in docs/collaboration/INBOX/Clawdia.md. Voca/Nous and Polis excluded.

## Deliverables in ~/workspace/geometry-2026-12-16/

1. migration-plan.md — every split/merge/new pole, plain words, with undo.
2. integrated/ — Praxi, Sage, Flex integrated JSONs (labels + new poles
   implemented; each base file <900KB). Minified + trailing newline, as shipped.
3. scripts/geometry_data.py + scripts/apply_geometry.py — exact edit script
   for oversize skins (Simul, Matter, Quanta, Chem, Theorica, Fores; Sex
   no-op). Run against current main at carry time; refuses if a new pole
   already exists. **Carry flag: YoBiche direct-git lane**, all copies
   (app/hosted/qa + capades-skins), byte-identical, then validation.
4. scripts/splits_merges_plan.py — splits/merges prepared, dry-run only
   (--check), applied to nothing. Plan-gated.
5. scripts/verify_geometry.py — verification, output below.

## Counts (base -> prepared; oversize = script dry-run to /tmp, not delivered)

- Praxi: topics 75->75, poles 225->230, reasons 536->546, 839710->846871 B. DELIVERED.
- Sage: 54->54, 182->184, 728->732, 747181->749796 B. DELIVERED.
- Flex: 32->32, 94->94, 379->379, 242827->242712 B. DELIVERED (labels only).
- Simul: 80, 237, 695 (labels only). Script/carry.
- Matter: 72, 216, 656 (label only). Script/carry.
- Quanta: 70, 221->223, 666->670. Script/carry.
- Chem: 76, 245->249, 986->994. Script/carry.
- Theorica: 74, 212->217, 784->794. Script/carry.
- Fores: 118, 346->355, 1041->1061 (9 counter-poles + 2 Islam reasons + label). Script/carry.
- Sex: 382 topics, 1600 reasons, unchanged (merges plan-only). Script/carry when gated.

Verification (verify_geometry.py, ALL CHECKS PASS): reason IDs unique in
every prepared skin; no pole below floor 2; pole keys match research keys;
samples byte-identical to base and every sample rating topic/pole resolves
(line/give/receive storage keys excepted as pre-existing); no sample rating
on any new pole (no invented ratings). Splits dry-run: every new end pole
>=2 reasons, IDs unique, 6 axis-itself reasons retired
(xsi0074#3 x2, xch0075 human#3, xch0047 linear#3, xth0043#3 x2).

## Labels implemented/scripted

Praxi xpr0001 Levins practical-manageability question+hovertip; Simul
xsi0071 blind->coordinated (name/question/hovertip/glyphLabel); Matter
xma0041 backscatter-immune -> backscatter-resistant (aspirational);
Fores xfo0044 assisted-dying label/hovertip distinguishing aid in dying
from euthanasia; Flex xfl0024 guide fork retired to number-free
steady/new shape (keys kept), xfl0029 Next Skin already number-free
(batch-5, verified). Islam reasons added: xfo0050 gambling-opposition,
xfo0112 created-souls (citations below).

## New poles, reasons floor 2, citations

Statistic: exact "No reliable statistic found." on every new pole except
xqa0023 N-naturalness and Sage Kimi/GLM, which carry dated named figures
in the skin text. Searches logged verbatim in the search log below;
citations are canonical sources, not search-result pages.

- praxi xpr0033:prediction-first-pluralism — Prediction-First Pluralism (MDL Is One Ledger Among Several) (2 reasons). Citation: Grünwald, P. (2007) The Minimum Description Length Principle, MIT Press (code-dependence of two-part MDL); Vehtari, Gelman & Gabry (2017) Practical Bayesian model evaluation using leave-one-out cross-validation, Statistics and Computing 27:1413-1432.
- praxi xpr0034:dense-structure-skepticism — Dense-Structure Skepticism (Signals Are Rarely Truly Sparse) (2 reasons). Citation: Donoho, Johnstone, Maleki & Montanari (2013) Compressed sensing over l^p-balls, arXiv:1103.1943 (strict sparsity highly idealized; weak l^p model); Candès & Wakin (2008) An introduction to compressive sampling, IEEE Signal Processing Magazine 25(2):21-30.
- praxi xpr0045:institutions-first-pragmatism — Institutions-First Pragmatism (Design for People, Not Axioms) (2 reasons). Citation: Arrow, K. (1951) Social Choice and Individual Values, Wiley; Roth, A. (2002) The economist as engineer, Econometrica 70(4):1341-1378 (design under real constraints); Gibbard (1973) / Satterthwaite (1975) strategy-proofness results.
- praxi xpr0056:big-data-with-correction — Big Data With Correction (Calibrate, Don't Discard) (2 reasons). Citation: Meng, X.-L. (2018) Statistical paradises and paradoxes in big data, Annals of Applied Statistics 12(2):685-726 (data-defect identity); Kim & Haziza (2014) Doubly robust inference with missing data in survey sampling, Statistica Sinica 24:25-42; Elliott & Valliant (2017) Inference for nonprobability samples, Statistical Science 32(2):249-264.
- praxi xpr0067:exploration-first-proportionality — Exploration-First Proportionality (Rigor Where It Pays) (2 reasons). Citation: Peng, R. (2011) Reproducible research in computational science, Science 334:1226-1227; Tukey, J. (1977) Exploratory Data Analysis, Addison-Wesley; Goodman, Fanelli & Ioannidis (2016) What does research reproducibility mean?, Science Translational Medicine 8:341ps12.
- chem xch0001:open-system-defect-regimes — Open-System & Defect Regimes (Composition Varies) (2 reasons). Citation: Kurnakov's daltonide/berthollide distinction; LibreTexts, Berthollides — A Challenge to Chemical Stoichiometry (wüstite Fe0.95O, vacancy compensation); Proust-Berthollet debate, law of definite proportions and its non-stoichiometric exceptions.
- chem xch0063:light-element-mainstream-first — Light-Element Mainstream First (2 reasons). Citation: Goodwin, C. (guest ed.) Ligands, orbitals, and applications across the f-block, Communications Chemistry collection (f-block long treated as textbook footnote); Cotton & Wilkinson, Advanced Inorganic Chemistry (mainstream scope).
- chem xch0045:synthesis-and-scope-first — Synthesis & Scope First (Mechanism as Needed) (2 reasons). Citation: Hammett, L. (1937) The effect of structure upon the reactions of organic compounds, JACS 59:96-103; Hansch, Leo & Taft (1991) A survey of Hammett substituent constants, Chemical Reviews 91:165-195 (scope and limits).
- chem xch0056:selective-reporting-proportionality — Selective Reporting, Proportionate Checking (2 reasons). Citation: Levinn & Pluth (2020) Learning from our mistakes: obligation to publish failed results, ChemRxiv 10.26434/chemrxiv.13141283 (the opposing case, for the burden it acknowledges); Organic Syntheses checking model as described in reproducibility-in-chemistry literature.
- theori xth0038:strong-systems-first — Strong Systems First (Prove, Don't Calibrate) (2 reasons). Citation: Simpson, S. (2009) Subsystems of Second-Order Arithmetic, 2nd ed., Cambridge; practice-based critique of reverse mathematics (encoding arbitrariness, theorem/proof distinction), ILLC thesis 2024.
- theori xth0014:affinity-for-continuous — Affinity for the Continuous (Analysis & Geometry) (2 reasons). Citation: Lovász, L. (2000) Discrete and continuous: two sides of the same?, GAFA 2000, 359-382 (continuous mathematics classical, physics-facing; discrete methods contrasted).
- theori xth0059:cohomology-one-tool-among-many — Cohomology: One Tool Among Many (2 reasons). Citation: Nathanson, M. (2000) Elementary Methods in Number Theory, Springer (elementary proofs as a distinct value); Arana, A. on purity of methods (Hilbert), Arctic Set Theory Workshop 2019.
- theori xth0070:equations-and-sets-suffice — Equations & Sets Suffice (2 reasons). Citation: Baez & Dolan (1998) Categorification, in Higher Category Theory, AMS Contemp. Math. 230; Khovanov, M. (2000) A categorification of the Jones polynomial, Duke Math. J. 101:359-426.
- theori xth0042:trust-and-post-publication-review — Trust, Use & Post-Publication Review (2 reasons). Citation: Hales Kepler proof refereeing history (panel 99% certain; Flyspeck formalization 2014); de Bruijn criterion and mechanical checking literature.
- quanta xqa0042:background-dependent-emergent — Background-Dependent / Emergent Spacetime (2 reasons). Citation: Smolin, L. (2005) The case for background independence, arXiv:hep-th/0507235 (background-dependent approaches incl. perturbative string theory); Rozali, M. (2008) Comments on background independence and gauge redundancies, arXiv:0809.3962.
- quanta xqa0023:n-naturalness — N-naturalness (Many Copies, Cosmological Selection) (2 reasons). Citation: Arkani-Hamed, Cohen, D'Agnolo, Hook, Kim & Pinner (2016) Solving the hierarchy problem at reheating with a large number of degrees of freedom, Phys. Rev. Lett. 117, 251801; Quanta longtail candidate note 2026-12-15.
- fores xfo0064:natural-knowledge-sufficient — Natural Knowledge Sufficient (Deist Reason) (2 reasons). Citation: Herbert of Cherbury, De Veritate (1624); Tindal, Christianity as Old as the Creation (1730); Paine, The Age of Reason (1794); Fores slice-2 longtail counter-pole candidate.
- fores xfo0013:open-theism — Open Theism (God Does Not Ordain Evil) (2 reasons). Citation: Pinnock, Rice, Sanders, Hasker & Basinger, The Openness of God (1994), InterVarsity; Boyd, G. God of the Possible (2000).
- fores xfo0072:sharia-personal-conscience — Sharia as Personal Conscience, Not State Law (2 reasons). Citation: An-Na'im, A. Islam and the Secular State (2008), Harvard UP; Akyol, M. (ed.) No Compulsion in Religion — No Exceptions (Cato); Qur'an 2:256.
- fores xfo0034:restorative-no-formal-discipline — Restorative Care Without Formal Discipline (2 reasons). Citation: Matthew 18 process and its restorative readings; Leeman, J. Church Discipline (2012), Crossway (the formal case, for contrast); TGC Africa, Church Discipline: Restoration and Excommunication.
- fores xfo0065:infrequent-celebration — Infrequent, Prepared Celebration (2 reasons). Citation: 1 Corinthians 11:25-29; Geneva Ecclesiastical Ordinances (1541) quarterly settlement; First Book of Discipline (1560).
- fores xfo0119:ordained-only-presidency — Ordained-Only Presidency (2 reasons). Citation: Catechism of the Catholic Church 1411, 1566; Anglican general-synod refusals of lay presidency (Sydney debate) as summarized in Divinity Atlas, The Lord's Supper.
- fores xfo0057:simple-commemoration — Simple Commemoration (No Commanded Feasts) (2 reasons). Citation: Westminster Confession 21.1 (regulative principle); Directory for the Publick Worship of God (1645), appendix on festival days; Colossians 2:16; Galatians 4:10.
- fores xfo0044:sanctity-of-life — Sanctity of Life (Never Intentionally End) (2 reasons). Citation: Catechism of the Catholic Church 2276-2279, 2282; John Paul II, Evangelium Vitae (1995) 64-67; CDF, Iura et Bona (1980).
- fores xfo0062:heaven-as-escape — Heaven as Escape (Disembodied Beatitude) (2 reasons). Citation: Philippians 1:23; 2 Corinthians 5:8; contrast Revelation 21-22 new-creation reading carried by the existing pole.
- sage xsa0017:kimi — Kimi (2 reasons). Citation: Artificial Analysis Intelligence Index v5, 4 Dec 2026 snapshot (Kimi K3.1 Pro 47, open-weight leader); Sage grounding owner call 2026-12-14 (Kimi 47 / GLM 32).
- sage xsa0017:glm — GLM (2 reasons). Citation: Artificial Analysis Intelligence Index v5, 4 Dec 2026 snapshot (GLM-5.3 32, weights public; GLM-5.4 hosted-only then); Sage grounding owner call 2026-12-14.

Reason additions:
- fores xfo0050:gambling-is-opposed-as-irresponsible new reason. Citation: Qur'an 5:90-91 (al-Ma'ida); Ibn Kathir, Tafsir on 5:90-91 (maysir as gambling, forbidden).
- fores xfo0112:created new reason. Citation: Qur'an 32:7-9; Qur'an 15:29 (ruh breathed into Adam).

## Search log (verbatim queries, 2026-12-16, sequential batches)

- critique minimum description length MDL model selection Bayesian predictive performance alternative
- compressed sensing sparsity assumption fails dense signals critique Donoho
- Arrow impossibility theorem practical institutional design critique mechanism design limits
- big data convenience samples can be corrected weighting Meng big data paradox critique
- reproducibility scripted pipelines exploratory analysis spreadsheet critique Peng Donoho
- non-stoichiometric compounds defect chemistry open system conservation mass Berthollet Proust
- mainstream chemistry light elements priority lanthanide actinide niche critique
- Hammett plot limitations physical organic chemistry mechanism scope synthesis first
- publishing failed reactions negative results chemistry burden selective reporting Organic Syntheses
- reverse mathematics criticism axiom economy strong systems mathematics Friedman Simpson
- cohomology overrated elementary methods mathematics categorification critique equations suffice
- long proofs refereeing trust post publication review mathematics verification burden
- background dependent quantum gravity emergent spacetime string theory perturbative fixed background argument
- N-naturalness Arkani-Hamed many copies Standard Model hierarchy problem 2016
- Kimi GLM open weight model Artificial Analysis intelligence index December 2026
- Islam gambling maysir Quran 5:90 soul created ruh Quran 32:9
- natural theology sufficient knowledge God deism Herbert Cherbury Paine Age of Reason revelation unnecessary
- sharia personal conscience reformist interpretation Islamic law not state enforced
- church discipline restorative justice excommunication critique membership
- infrequent communion quarterly Lord's Supper ordained only administer Eucharist tradition
- sanctity of life euthanasia opposed Catechism 2277 Evangelium Vitae assisted suicide
- Puritan simple observance Christmas Easter not commanded scripture regulative principle
- continuous mathematics analysis affinity discrete combinatorics philosophy

## Discrepancies and judgement calls (plainly)

- Ruling says "Matter background-independence counter-pole and
  N-naturalness pole"; both topics live in Quanta (xqa0042, xqa0023),
  Matter has neither. Prepared in Quanta; Matter got its named label fix
  only. If Jason meant Matter monopoles too, that is a further batch.
- "Simul/Quanta/Matter flagship-vs-bespoke poles": the flagship-vs-bespoke
  axis is Simul xsi0074; Quanta's crossed-axis analogue xqa0065 included;
  Matter has no crossed-axis topic. Chem/Theorica both-ends = xch0075,
  xch0047, xth0043 (xch0026 give/receive kept as fluency).
- Chem/Theorica "missing counter-poles" read as all their monopoles
  (4 + 5), matching Praxi's five. Fores: all 9 monopoles are stance
  topics, so all 9 got counters; no appetite-only Fores topic found to
  leave labelled. Simul/Matter/Quanta monopoles beyond the named
  background-independence were not in the ruling and were left alone.
- Sage: Kimi + GLM added, Llama kept (dated staleness in its existing
  statistic). Replacing Llama would retire a rated pole; adding is
  additive. 6-pole rendering + monopole-scalar fixture translation are
  the two landing checks flagged in the migration plan.
- Simulation overlap sharpened, not merged (ruling allowed either);
  Sex overlaps otherwise untouched.
- Freeze snapshots/records/pins: landing must re-freeze in the same
  landing (YOBICHE-2026-12-16-FREEZE-REFREEZE). Not done here; nothing
  landed.

## Landing order for parent

1. Show migration-plan.md (plan gate for splits/merges; new-pole shape
   translation noted there).
2. Land labels + new poles: integrated Praxi/Sage/Flex copies to all
   copies; oversize via apply_geometry.py in YoBiche carry lane;
   re-freeze; YoBiche validation incl. Sage 6-pole rendering and
   monopole fixture translation.
3. Splits/merges only after the plan is shown and Jason says go;
   splits_merges_plan.py specs + archive/undo per plan. Deploy Jason's pull.
