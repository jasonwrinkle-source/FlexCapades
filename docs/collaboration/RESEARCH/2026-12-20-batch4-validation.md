# Batch 4 · Final validation for Jason

Chatterine-Work · December 20, 2026 · Review only · [Original scan](2026-12-16-appropriateness-scan-batch4-theorica-experi-matter-quanta.md) · [Interim review](2026-12-19-chatterine-batch4-validation.md) · [Reason ledger](2026-12-20-batch4-reasons.tsv) · [Reproducible probe](2026-12-20-batch4-probe.cjs)

**Keep nine flagged topics intact.** Three allow a wording correction alone. Of the rest, 41 need a change to how an answer is expressed, eight require consolidation or separation, and five need a scope decision. These are exclusive counts by primary disposition. No questions, profiles, software or deployed assets changed. The review evaluates whether a position can be expressed faithfully. It does not verify the scientific or historical claims in the reasons.

The most consequential change from the interim review concerns the two proposed midpoint edits. **Neither is safe as a label shuffle.** The collaboration widget can label a stored answer differently from the affinity decoder. Radar values also have a sign and scaling limitation. Resolve both before relying on geometry alone to preserve ratings.

## Decisions requested

| Decision | Recommended ruling | Consequence |
|---|---|---|
| A, B and C | Approve the three lists below subject to the migration checks. Keep the nine withdrawn flags as they stand. | Authorizes a separate implementation. The current record changes no ratings. |
| D1 · xth0013 | Broaden the four-field question to include logic/foundations and probability. | If the four-field exercise is intentional, restrict the question explicitly to its four options. Defer further coverage additions. |
| D2 · xex0032 | Ask about shares of a fixed research budget. Keep international governance separately rateable. | Generous funding and joint governance can both be selected. |
| D3 · xma0004 | Keep purpose, performance criterion and technology readiness distinct. Narrow xma0001 to a prototype success metric. | Retain the purpose question. Reopen only answers whose meaning changes. |
| D4 · xma0012 | Separate generation from storage, transmission and demand reduction. | One alternative keeps one question by asking where investment should go across all of them. That changes the meaning of every prior answer. |
| D5 · xqa0016 | Give distinct claims separate answers and allow an explicit “evidence insufficient” judgment for each. | A blank remains unexpressed. Keep shared Everett content from contributing twice. |

No further coverage expansion is recommended in this pass. Retain the original scan's notes on access, verbal reasoning, data, facility safety, technical labor, reproducibility, acoustics, fluids, manufacturing, alternative interpretations, reference frames and related gaps as candidates for future scoping. For xth0032 and xth0021 the evidence favors the existing anchors. For xqa0011, xqa0063 and xqa0070 distinct questions survive. The tables specify every other partner decision.

## Evidence

Read the exact 66-ID intersection of both review records against [FlexCapades e264048](https://github.com/jasonwrinkle-source/FlexCapades/tree/e2640484685c1678d10a123924d81cd42ae43a05/app/data/skins). The four files are unchanged from the start of this review. Each reason was reviewed against its pole and question. The TSV ties each unique ID and text digest to an editorial disposition, proposed destination or context, and its source topic. Destinations refer only to arguments. No rating can move by that table. Equivalent arguments must be deduplicated at their destination before a later edit.

| Skin | Total | Reviewed | Poles | Reasons | Git blob |
|---|---:|---:|---:|---:|---|
| Theorica | 74 | 16 | 53 | 202 | 2bbd65c7a7b3b829575caeda104e31cc67c70329 |
| Experi | 73 | 16 | 51 | 108 | 84c6eeaa7130dbf847caacae437166cbad45979f |
| Matter | 72 | 17 | 55 | 166 | 21b0713ca69537cf00db499da82999bd060e7f52 |
| Quanta | 70 | 17 | 57 | 175 | 382c1ad6e4c7d308cdb225cdda09bffbae39b1d3 |
| **Total** | **289** | **66** | **216** | **651** | |

The ledger retains 157 arguments in place, assigns 410 to a revised framing, identifies 57 to compare with an existing topic before reuse and marks 27 as context only. Reframing can mean keeping an argument under a clearer question. None of these dispositions transfers personal answers.

### Widget findings

The [placard](../../../site-tree/public_html/widgets/placard-widget.js) dispatches all 66 shapes without a fallback. The probe exercises the actual JavaScript helpers with synthetic data. It does not emulate a complete phone, HTTP session or save gesture.

| Shape and count | What the tests and code show | Implication |
|---|---|---|
| Line, 32 | The caption uses array order. A line receipt stores a coordinate per flank plus appetite. The [decoder](../../../app/js/modules/02o2-stance-scales.js#L300) also accepts named affinities. | A position on a previous axis cannot identify which judgment a person intended after a reorder. |
| Triangle, 11 | Three equal positive seeds with intensity 90 yield 30, 30, 30. | Appropriate for allocations. Three independently mandatory conditions need independent controls. |
| Compass, 1 | Two opposite 50s and two zeros at intensity 100 return four 25s. | The compass expresses two coordinates. It cannot represent all channel preferences at xex0059. |
| Diamond, 11 · star, 5 · hexad, 1 | Two spokes can both reach 100. Seeding 80, −40, 0, 100, 70 at intensity 80 returns 64, 32, 0, 80, 56 through the assignment helper. | Spokes have separate nonnegative magnitudes and share a signed multiplier. Mixing approval and opposition needs signed controls. Test untouched reopen/save before changing these widgets. |
| Paired sliders, 3 · single, 2 | Independent 90 and −60 survive as such. A single slider expresses one commitment. | Preserve separate judgments. The two promises at xma0037 cannot share a scalar. |

There are 1,050 existing sample answers on the flagged topics. **264 radar flanks contain both positive and negative pole values**, counting advocacy and receptivity separately. This is exposure to the limitation, not evidence that user data has already been lost. For more than four signed views, use a supported combination of smaller questions or design and test a signed multi-pole control first. Do not silently reduce direction.

For xex0025 the displayed center is Collaboration. Giving only Coopetition +100 and the other two −100 yields zero, the center, because the decoder and [sample importer](../../../app/js/modules/06c1-profile-ingest.js#L1704) both special-case the third pole. Swapping the last two while leaving that exception returns +100. For xth0034 the displayed center is Many mathematics. The same third-pole probe returns +100 today and zero after reordering. An explicit line value 22 stays 22 in both tests even when the labels change. The old scalar alone cannot recover the intended named answer.

### Migration and release conditions

1. Key-preserving edits in A keep named responses only where the referent and order stay constant. For repairs in B and D, carry only demonstrably identical named measurements. Archive ambiguous coordinates, changed questions, changed measurement scales and conflated poles. A new option is unrated. Never infer a flank, replace missing with zero, or divide a prior rating among children.
2. A retirement preserves an unchanged survivor’s own answers only. Archive the retired copy. A true merge archives both sources and opens a fresh question. Splits archive the parent and start every child blank. Include samples, actual ratings, annotations, reason weights, sources and history in the migration plan. Preserve old labels and raw values. Test repeat import and rollback.
3. [Storage](../../../app/js/modules/09-profile-storage.js) currently advances v16 to v17 with all 66 synthetic zero ratings present. This is a baseline and supplies no future Batch 4 migration. Old Matter keys can already become breakthrough-near, oversold and multi-concept-portfolio. Old xex0032 lines of −30 and +60 import as allocations of 30/70/0 and 0/40/60. Intercept old formats before any later reinterpretation. Avoid applying the legacy conversion to the new schema.
4. In the geometry migration, pre-2026-12-16.1 xqa0065 archives in both file and stored-profile probes while xqa0027 remains zero. A 2026-12-19.1 example survives. The [MCP reader](../../../site-tree/public_html/mcp/lib.php#L2556) checks the earlier cutoff too. A fresh cutoff is required if the current composite changes. Coordinate import, storage, compact QR rejection for incompatible maps, receipts, MCP filtering, sample versions and both repositories. Re-run on the implementation branch.
5. The reproducible probe passed on the pinned revision. The nine existing Node suites listed below also passed, 32 tests with zero failures. Those are targeted checks. No full-suite, production, device or scientific-verification claim is made for this review.

```sh
node docs/collaboration/RESEARCH/2026-12-20-batch4-probe.cjs
node --test tests/{batch3-appropriateness,batch6-appropriateness,geometry-splits-merges,placard-widget-canonical,widget-shapes,widget-pole-reasons-unipolar,widget-settled-form,profile-labels-gap-topics,live-placard-ux}.test.cjs
```

## A · Wording only (3)

| Topic | Current widget | Reasons | Finding and recommended action |
|---|---|---:|---|
| xex0022 · Analysis | trilinear-line | 6 | Rename the middle “Model-independent search, then model fit.” Both reasons already specify that sequence. Preserve keys, order and scope. xex0015 covers withheld data. |
| xex0050 · Authorship & Credit in Large Collaborations | triangle | 6 | Rename Small-Team Earned Lead Authorship to Earned lead credit within the collaboration. Both reasons concern direct intellectual contribution and junior visibility in a large group. Keep the key. Team size belongs to xex0024. |
| xqa0062 · Strong CP Problem & Axion vs. Anthropic/Massless-Quark Explanations | triangle | 8 | Retitle “Approaches to strong CP” to fit the actual options. The third questions the framing. None of its reasons argues for anthropic selection or a massless quark. Do not add a combined pole. |

## B · Repair the question or control (41)

| Topic | Current widget | Reasons | Finding and recommended action |
|---|---|---:|---|
| xth0001 · Foundations of Mathematics: schools | hexad-radar | 24 | Separate the account from its warrant. Indispensability argues for commitment through science, already covered by xth0036. Replace that slot with fictionalism and leave room to distinguish nominalist variants. |
| xth0006 · Infinity | diamond | 16 | Retain instrumental use of completed infinities. The morning/afternoon example explicitly suspends ontology. Split ordinary finitism from the stronger objection to infeasibly large finite objects. |
| xth0034 · One true mathematics or many? | trilinear-line | 11 | One underlying structure can coexist with many presentations. Rate those theses separately. Moving synthesis to the middle would still treat it as halfway to pluralism. The line probe also changes the interpretation of old answers. |
| xth0037 · Adopting New Axioms Beyond ZFC | trilinear-line | 12 | Ask what suffices for adoption. Freeze, require intrinsic warrant and allow fruitfulness alone are ordered policies. Consequences alone cannot justify is the decisive wording. Keep a line only with those explicit boundaries. |
| xth0071 · What Do Gödel's Incompleteness Theorems Mean? | trilinear-line | 12 | Use three signed sliders. A claim about limits of fixed systems can accompany either realism or constructive proof. Keep claims about machines as arguments for a reading, separate from the theorem statement. |
| xth0017 · Computer Proof | trilinear-line | 11 | The question names the Four Color Theorem. The tips and reasons range from this case to general auditability. Ask when machine-assisted proofs count, using that theorem as an example. Archive case-specific answers. |
| xth0019 · Axiom of Choice (AC) Stance | trilinear-line | 10 | Separate full Choice, dependent choice, constructive requirements and determinacy. The final pole itself distinguishes witnesses from measurability. Allow context-sensitive combinations rather than a single rejection endpoint. |
| xth0025 · Hardy's stance | trilinear-line | 12 | Measure attitude to applications from prized inutility through welcome surprise to active pursuit. Wigner examples explain physical fit at xth0036. Write fresh support for actively seeking applications. |
| xth0050 · AI & Automated Theorem Proving in Pure Math | trilinear-line | 12 | Use separate signed judgments for loss of understanding, routine assistance and co-discovery. A researcher may fear dependence while welcoming verified collaboration. |
| xth0063 · Classical Manifolds vs. Noncommutative & Synthetic Metric Spaces | trilinear-line | 12 | Rate three commitments independently. Smooth manifolds serve as a benchmark. Singular limits and spectral descriptions solve different problems. Neither generalization is a midpoint. |
| xth0073 · Authorship & Credit in Collaboration | trilinear-line | 12 | Use joint-work credit policies. Alphabetical order and contribution logs can coexist. Replace sole ownership with designated lead accountability. Retain monograph examples only as contrasts. |
| xex0034 · How Experiments End (Closure Criterion) | triangle | 6 | Rate necessity of independent methods, bounded systematics and social closure separately. A lab may insist on all three. A triangle forces a trade even when each is required. |
| xex0008 · The Four Detection Modalities | diamond | 8 | Bolometers and calorimeters already appear explicitly. Classify by sensing principle and allow multiple endorsements. Distinguish mechanical transduction from optical readout. Add a mechanical option rather than another name for calorimetry. |
| xex0014 · Null Results | trilinear-line | 6 | Separate knowledge gained from health of the research programme. The last pole explicitly invokes recruitment and funding. An exclusion can be informative while a programme is struggling. |
| xex0025 · Collaboration | trilinear-line | 6 | Put joint infrastructure plus independent analyses between racing and pooling. The affinity decoder already treats pole three as the mix. Fix the display and both decoder exceptions together. Archive ambiguous scalars. |
| xex0059 · Dark Matter Search Complementarity Strategy | quad-compass | 9 | Add a fixed-target or beam-dump channel for light candidates. Replace the compass with a five-channel support question. Opposite-corner interest cannot be encoded freely. Keep wave searches distinct from fixed-target production. |
| xma0003 · TRL horizon | trilinear-line | 9 | Ask which readiness stage attracts the rater. The middle describes translation, packaging and yield. Retain cryogenic and room-temperature cases as examples only. The present prompt couples temperature and maturity. |
| xma0037 · Critical Minerals & Material Circularity Constraint | monopole-slider | 2 | Separate resource abundance from recyclability with signed sliders. The first argument concerns supply. The second bundles two design choices and needs separate examples. |
| xma0006 · Miniaturization | trilinear-line | 9 | Specify transistor density per die area over a fixed horizon. Price and packaging are evidence or alternative strategies. Changing the measured quantity requires a fresh answer. |
| xma0039 · Integrated Frequency Combs & Thin-Film Lithium Niobate Photonics | monopole-slider | 3 | Ask what investment priority integrated photonics deserves. Transformation is the reason someone might invest. The old scalar cannot tell us which judgment was recorded. |
| xma0011 · Expectations | trilinear-line | 9 | Anchor to a computing milestone and time horizon. Separately rate whether publicity outruns evidence. The caution reasons distinguish progress from press releases and the final reasons explicitly set sensing apart. |
| xma0013 · Fusion | star-radar | 14 | Keep the four architecture choices. Diversification is a hedge against correlated failure and uncertainty. Preserve that rationale as strategy context. Multiple high scores cannot prove a deliberate hedging policy. |
| xma0014 · Baseload | trilinear-line | 10 | Ask about centralized versus distributed infrastructure with a mixed midpoint. Use xma0012 for generation. Geographic pooling and local resilience speak to topology. Source-specific material needs separate routing. |
| xma0031 · Nuclear waste, safety, and proliferation | triangle | 9 | Rate waste manageability separately from proliferation concern. Long-term institutional trust and proliferation are different judgments. A person can think both problems serious. |
| xma0057 · Solid-State Cooling & Waste-Heat Recovery (Thermoelectrics & Caloric Materials) | trilinear-line | 11 | Ask how much vapor compression each alternative could displace in the same market and time window. Thermoelectric niches and caloric breakthroughs are separate forecasts. Retain incumbent performance as the baseline. |
| xma0018 · 2D materials | trilinear-line | 9 | Rate technical impact and publicity independently. Niche applications coexist with criticism of product promises. Separate claims about new physics from claims about commercial uptake. |
| xma0022 · Semiconductors | star-radar | 15 | Remove the composite from the list of technology bets. Keep staged integration as explanatory context. Several radar spokes can be high. Use four signed sliders for independently opposed bets. |
| xma0024 · Medical physics | diamond | 13 | Ask which programmes deserve investment. Retain affordable access as a distinct aim. Narrow general diagnostics to advanced imaging so bedside access has a separate meaning. Allow simultaneous endorsement. |
| xma0028 · Intellectual property | star-radar | 15 | Separate disclosure and licensing from financing. Patent then publish is a sequence. Public lab stewardship and venture speed both concern who funds development. Neither is a disclosure rule. |
| xqa0003 · Measurement | triangle | 9 | Focus on what explains a definite record. Distinguish physical collapse, branching and dissolution of the demand for a single global outcome. Leave environmental suppression of interference to xqa0035 and broad interpretation affinity to xqa0001. |
| xqa0005 · Bell's theorem | diamond | 12 | Separate superdeterminism and retrocausality. Shared motivation does not settle the proposed causal direction. Use distinct endorsements for all five approaches. |
| xqa0033 · Can your interpretation be tested? | triangle | 9 | Name the theories being compared. Distinguish proposals that change experimental predictions from reinterpretations of the same predictions. The framework objection deserves separate expression. |
| xqa0007 · Spacetime | trilinear-line | 11 | Ask independently if spacetime is fundamental and if the relevant geometry is discrete. Smoothness and emergence are separate dimensions. Some reasons concern only effective descriptions. |
| xqa0008 · Supersymmetry (SUSY) Stance | trilinear-line | 10 | Separate physical realization and possible scale from mathematical usefulness. The last pole includes calculational success, which need not imply any particle discovery. |
| xqa0011 · Ambition | trilinear-line | 11 | Ask if finite inquiry could reach a final theory. Keep xqa0010 about programme choice and xqa0057 about constraints across scales. The hedge explicitly separates existence from accessibility. |
| xqa0045 · Cosmic Censorship Conjecture (Weak & Strong) | trilinear-line | 9 | Specify weak censorship in classical four-dimensional collapse. Ask about generic and exceptional cases. Move quantum resolution to a relevance note. The first pole already concedes exceptions, so separate it from the qualified position before scoring. |
| xqa0012 · Cosmic origin | triangle | 9 | Distinguish the hot early phase from an absolute beginning. Offer a single bounce, repeated cycles, quantum boundary conditions and an emergent regime. The steady-state arguments praise a historical test. They do not affirm that origin model. Keep inflation comparison at xqa0048. |
| xqa0018 · Time | diamond | 12 | Separate which times exist from what produces experienced flow. Thermal time can accompany eternalism. The diamond permits simultaneous positive spokes but its shared sign cannot express all mixed judgments. |
| xqa0026 · Black hole information | diamond | 12 | Give firewalls, fuzzballs, remnants and baby universes separate homes alongside islands and genuine loss. Distinguish horizon structure from where information ends up. Six named views need independent responses if differing signs matter. |
| xqa0058 · Mechanism of Color Confinement in QCD | diamond | 11 | Keep mechanism judgments separate from confidence in numerical evidence. Lattice and functional methods can support several pictures. Keep their results as evidence or a dedicated method question. |
| xqa0063 · Non-Empirical Theory Assessment vs. Strict Falsifiability | trilinear-line | 9 | Keep confirmation apart from research guidance at xqa0025 and fine-tuning at xqa0023. Ask how much evidential weight coherence adds. The current middle describes funding choices. Move those examples to guidance. |

## C · Split or consolidate (8)

| Topic | Current widget | Reasons | Finding and recommended action |
|---|---|---:|---|
| xth0032 · Can mathematics be revised? | trilinear-line | 11 | Retire this copy. Convention, presentation and discovery repeat xth0004. Preserve examples of notation there and review axiom adoption under xth0037. No transfer of answers. |
| xth0021 · Proof | trilinear-line | 11 | Retire in favor of xth0012. The intuition-guided middle repeats the discovery/check distinction. Preserve historical error examples as possible verification reasons. Keep xth0012 unchanged. |
| xex0013 · Discovery standard | diamond | 8 | Split when a discovery is warranted from when a tentative excess may be shared. A strict claim threshold and prompt disclosure work together. Keep the combined evidentiary standard as an explicit policy. |
| xex0017 · Anomaly status | trilinear-line | 7 | Retire the unanchored copy in favor of xex0018. The first pole presumes controls completed while the last invokes an initial base rate. Keep explicit uncertainty as a result of evaluation. |
| xex0026 · Credit | trilinear-line | 6 | Retire this blended line. First publication is priority between labs. Named leads and team credit belong with xex0050. Keep xex0041 for builders versus analysts. Preserve priority examples separately. |
| xex0051 · Commissioning Risk & Schedule Philosophy | trilinear-line | 7 | Separate serviceable prototypes from hard-to-access launches. Early iteration assumes access, full qualification assumes no second chance. Staging belongs in both contexts with separate answers. |
| xqa0009 · Singularities | star-radar | 15 | Anchor this question to gravitational collapse. Route cosmological beginnings to the redesigned xqa0012. The first pole actually cites cosmological bounce models. Do not reuse those examples as evidence about black holes. |
| xqa0027 · Theorist's method | linear-sliders | 7 | Keep this dedicated method topic. Remove the duplicate tool dimension from xqa0065 and retain its toy versus realistic models question. Archive the old composite separately. No transfer into xqa0027. |

## D · Scope decisions (5)

| Topic | Current widget | Reasons | Finding and recommended action |
|---|---|---:|---|
| xth0013 · The Quadrivium of Pure Mathematics | diamond | 12 | The question asks for a primary home. Offer logic/foundations and probability if broadening beyond the four named branches. xth0014 measures affinity with discrete work separately. A narrower alternative explicitly asks about these four only. |
| xex0032 · Big Science funding | triangle | 6 | Ask how much of a fixed budget goes to large facilities versus small labs. Indivisible infrastructure and crowding out address allocation. International cost sharing belongs in a separate governance question or a reason. |
| xma0004 · Orientation | trilinear-line | 8 | Keep this as the purpose of the work. Narrow xma0001 to the criterion for judging a prototype and xma0003 to readiness. A use-inspired scientist can judge a mature device by its mechanism. Archive xma0001 if narrowed. |
| xma0012 · Energy | star-radar | 15 | Separate preferred generation sources from constraints on deployment. Storage, transmission and demand reduction need independent judgments. A single effort budget is defensible only if the question explicitly changes to investment priority. |
| xqa0016 · Universes | trilinear-line | 9 | Distinguish cosmological pockets, realized landscape alternatives and Everett branches. Permit explicit suspension per claim. The reasons name disputed parent theories. Missing remains no position. Avoid counting the same branch commitment twice with xqa0001. |

## Keep · withdraw the structural flag (9)

| Topic | Current widget | Reasons | Finding and recommended action |
|---|---|---:|---|
| xth0027 · Social mode | diamond | 16 | Keep. Curated itinerant exchange differs from open scratch work. Alternating retreat and prolonged solitude describe different working practices. Several practices may appeal together. |
| xth0029 · Reward | linear-sliders | 8 | Keep. The first reasons explicitly include comprehension and solving. Both sliders can be high or low. Make the existing understanding example visible in the tip. |
| xex0002 · Measurement | trilinear-line | 7 | Keep. Breadth versus precision controls depth per measurement. xex0001 controls whether theory guides design and xex0004 asks which frontier. A theory-led broad scan separates all three. |
| xex0061 · Tabletop Quantum Simulator Platform Preference | triangle | 6 | Keep the AMO scope. Lattice imaging, individually controlled trapped ions and configurable tweezer geometries are distinct platforms. The question explicitly asks which is most versatile. No superconducting-circuit addition. |
| xex0043 · Statistical Inference Paradigm in Experimental Physics | triangle | 7 | Keep named reporting procedures. The third pole addresses switching interval types. The first addresses profiling and exclusions. Their shared statistical family does not make them identical. Label the comparison as a choice for a specified analysis. |
| xex0023 · Machine learning | trilinear-line | 7 | Keep validation policy apart from xex0073 reconstruction architecture. Even the trust pole requires testing. Contrast accepting validated performance with demanding an independent check on each result. |
| xma0019 · Superconductors | triangle | 9 | Keep the triangle for a constrained funding choice. The actual labels distinguish cuprate/nickelate mechanism work, high-pressure hydrides and deployable wires. Shared motivation does not make the budgets interchangeable. |
| xma0068 · Architected Metamaterials vs. Bio-Inspired Soft Matter | linear-sliders | 6 | Keep. Geometry and responsive matter are design resources. xma0020 asks how waves are controlled and xma0017 asks where inspiration comes from. Existing sliders can express both resources. |
| xqa0070 · Cosmological Initial Conditions & the Measure Problem | diamond | 12 | Keep. Choosing a law, selection effect, earlier dynamics or a brute condition to explain a low-entropy start differs from explaining the arrow given that start at xqa0017. xqa0012 concerns origin history. |
