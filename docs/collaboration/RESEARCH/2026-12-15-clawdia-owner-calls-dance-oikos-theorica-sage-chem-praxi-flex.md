# Owner-call implementation — Dance, Oikos, Theorica, Sage, Chem, Praxi, Flex (+Reggaeton) — 2026-12-15 — clawdia

Signed: clawdia. Local preparation only, NO push. Implements YOBICHE-2026-12-15-GROUNDING-BATCHES-RULINGS items 2 (labels for these skins), 4 (layering + Dance Teaching/Feedback split by setting), 5 (statistic presentation), 6 (move triggers), 7 (additions/retirements), 8 (proxies), as flagged in the grounding records. Batch-3 geometry NOT implemented except the Dance setting split. Jason ruled 2026-12-15 11:25 CST "yes" / 11:26 "go ahead" (relayed by YoBiche).

Fresh bases fetched 2026-12-15: FlexCapades main 71837c1e1ac4ceeb44ec6abc165292553504e735, capades-skins main c9dec8bd415acb4933c8a4b2f33c44bb42141bd7 (HTTPS git; SSH reset by egress proxy, standing ok 2026-12-05 cited). All seven fresh skins byte-identical to the grounded integrated files. Output JSONs are minified + trailing newline, same serialization as shipped.

Invariants verified by deep-diff against fresh bases: topic/pole/reason counts unchanged in every skin; reason IDs unchanged and unique; pole keys, widget, archetype, type, risk, glyph unchanged (zero geometry diffs); no pole below floor of 2; samples/top-level fields untouched. Dance split keeps both topic IDs (xda0053 practica/class, xda0082 social floor) — no topic deletion, no ratings migration.

## Dance (incl. Reggaeton xda0034) — dancecapades-integrated.json

### Item 2 — direction & labels (fix labels, not reasons)
- xda0034 question -> Reggaeton (perreo): the dembow pulse, close and grounded, hips keeping the beat — perreo has no formal lead-and-follow system, so who sets the negotiated pulse, who answers it, and how do you trade?
- xda0034 give_label -> set the pulse
- xda0034 receive_label -> answer the pulse
- xda0034 Reggaeton reframed to negotiated pulse; role-neutral reasons kept verbatim
- xda0053 hovertip issue aligned
- xda0082 hovertip issue aligned
- xda0012 name -> Foxtrot (International)
- xda0012 question -> The foxtrot: International style — silk in motion, all glide and flow — do you lead it, follow it, or trade?
- xda0015 name -> Cha Cha (International)
- xda0015 question -> Cha cha: International style — cheeky, syncopated, all hips and timing — do you lead it, follow it, or trade?
- xda0016 name -> Rumba (International)
- xda0016 question -> Rumba: International style — the slow burn of Latin ballroom, every step a sentence — do you lead it, follow it, or switch?
- xda0020 question -> Mambo: on the two, sharp and hot, straight out of the Palladium — American Rhythm (hold 1, break 2) and New York on-2 (step 1-2-3, break 2/6) both live here; do you lead it, follow it, or switch?
- xda0044 give_label -> lead position
- xda0044 receive_label -> follow position
- xda0045 give_label -> lead position
- xda0045 receive_label -> follow position
- xda0044 question -> Square dancing: the caller calls, the square answers — promenade home. The caller directs the figures; lead/follow here are positions in the square, either dancer may take either. Which position do you take, or do you switch?
- xda0045 question -> Contra dancing: the long lines, the neighbor swing, a whole hall moving as one machine — the caller directs the figures and the roles are positional (lark/robin), either dancer may take either. Which position do you take, or do you trade?
- xda0047 question -> Zydeco & Cajun — two distinct traditions sharing floors and accordion: Black Creole zydeco (syncopated, rubboard and backbeat) and Acadian-descended Cajun (fiddle-led two-step and waltz). Do you lead it, follow it, or trade?
- xda0033 question -> Cumbia: the social lead/follow dance of the family floor, with the folkloric circling courtship — skirt swirling, candle in hand — behind it in spirit. Do you lead it, follow it, or trade?
- xda0007 question -> Dancing in a circle: no lead, no follow, just the ring and the rhythm — cyphers and folk rings where the group is the partner. (Rueda is the exception that proves it: couples keep lead/follow inside the circle.)
- xda0039 question -> The cabeceo is the nod across the room that asks for a dance and answers it — a consent ritual, no words and no walk of shame.
- xda0039 hovertip issue aligned
- R:xda0049:self#3 text revised
- xda0069 question -> Dance weekends & exchanges — two formats in one topic: workshop weekends (classes all day) and exchanges (classes optional by design, dancing is the point). A suitcase, a new city, three nights of nothing but dancing with people who flew in for exactly that.

### Item 4 — Dance Teaching/Feedback split by setting (the one approved geometry-adjacent change)
- xda0053 name -> Teaching in class & practica
- xda0053 question -> Teaching where teaching belongs — class and practica: correction as mentorship, invited and expected, on the practice floor rather than the social song.
- R:xda0053:self#1 text revised
- R:xda0053:self#2 text revised
- R:xda0053:self#3 text revised
- xda0053:self move sharpened: correction in practica delivered as condescension, or carried uninvited onto the social floor — tolerance ends at being lectured by a stranger mid-song.
- xda0082 name -> Feedback on the social floor
- xda0082 question -> On the social floor (not class, not practica): should partners ever offer technique tips during a social dance, or save coaching strictly for the practice setting?
- xda0053/xda0082 split by setting (practica/class vs social floor); both topic IDs and all reason IDs kept, no ratings migration

### Item 4 — overlapping topics kept as deliberate layering, wording differentiated
- xda0002 question -> The close embrace as a role: chest to chest, one shared axis — do you lead it, follow it, or melt between the two? (How close the embrace itself should be is the neighbouring Embrace Distance stance.)
- xda0074 question -> Embrace distance as a stance: how close and continuous should torso contact be during a dance, whichever role you take?
- xda0001 question -> Partnering role as identity: when you partner-dance, where do you live — leading, following, or switching between the two? (How initiative is shared moment to moment is the neighbouring Role Dialogue stance.)
- xda0076 question -> Role dialogue as stance: how should initiative and musical interpretation be shared between lead and follow, moment to moment, whichever role you live in?

### Item 5 — statistic presentation
- xda0001:lead statistic revised
- xda0049:self statistic revised
- xda0051:self statistic revised
- xda0005:self statistic revised
- xda0005 undated/unrefereed von Kleist figure dropped to exact no-statistic marker (item 5: undated dropped)
- xda0008:self statistic revised
- xda0073:self statistic revised
- xda0010:give statistic revised
- xda0010:receive statistic revised
- xda0011:give statistic revised
- xda0011:receive statistic revised
- xda0012:give statistic revised
- xda0012:receive statistic revised
- xda0013:give statistic revised
- xda0013:receive statistic revised
- xda0015:give statistic revised
- xda0015:receive statistic revised
- xda0016:give statistic revised
- xda0016:receive statistic revised
- xda0066:self statistic revised
- xda0063:self statistic revised
- Dance corrected statistics confirmed shipping (HyperDance controlled stepping, tanda three-or-four + TangoTecnia 2014, quickstep 200–208 BPM, Yang p-values dropped); WCS registry / Blues local / choreographed regional / improvisation small-trial proxies kept as labelled, dated, denominator-stated barometers
- xda0074:elastic-conversational identical statistic cross-referenced to xda0074:close-chest-to-chest
- xda0074:open-visual-frame identical statistic cross-referenced to xda0074:close-chest-to-chest
- xda0075:grounded-elastic-tension identical statistic cross-referenced to xda0075:feather-light-sensitivity
- xda0001:switch identical statistic cross-referenced to xda0001:follow
- xda0076:co-created-conversation identical statistic cross-referenced to xda0076:crisp-clear-direction
- xda0076:frequent-role-switching identical statistic cross-referenced to xda0076:crisp-clear-direction
- xda0078:intermittent-check-ins identical statistic cross-referenced to xda0078:sustained-warm-gaze
- xda0078:inward-kinesthetic-focus identical statistic cross-referenced to xda0078:sustained-warm-gaze
- xda0010:receive identical statistic cross-referenced to xda0010:give
- xda0011:receive identical statistic cross-referenced to xda0011:give
- xda0012:receive identical statistic cross-referenced to xda0012:give
- xda0013:receive identical statistic cross-referenced to xda0013:give
- xda0015:receive identical statistic cross-referenced to xda0015:give
- xda0016:receive identical statistic cross-referenced to xda0016:give
- xda0025:receive identical statistic cross-referenced to xda0025:give
- xda0026:receive identical statistic cross-referenced to xda0026:give
- xda0080:expressive-solo-flair identical statistic cross-referenced to xda0080:clean-minimalist-lines
- xda0074:close-chest-to-chest marked topic-level (recorded once)
- xda0075:feather-light-sensitivity marked topic-level (recorded once)
- xda0001:follow marked topic-level (recorded once)
- xda0076:crisp-clear-direction marked topic-level (recorded once)
- xda0078:sustained-warm-gaze marked topic-level (recorded once)
- xda0010:give marked topic-level (recorded once)
- xda0011:give marked topic-level (recorded once)
- xda0012:give marked topic-level (recorded once)
- xda0013:give marked topic-level (recorded once)
- xda0015:give marked topic-level (recorded once)
- xda0016:give marked topic-level (recorded once)
- xda0025:give marked topic-level (recorded once)
- xda0026:give marked topic-level (recorded once)
- xda0080:clean-minimalist-lines marked topic-level (recorded once)

### Item 6 — already-met move triggers sharpened to next unmet condition
- xda0034:receive move sharpened: I would lose interest if answering the pulse meant copying every movement or accepting unwanted closeness.

### Item 7 — additions/retirements accepted as flagged
- Dance additions accepted as integrated (rumba cross-body reason, dips/lifts consent-framed reasons); no retirements

## Oikos — oikoscapades-integrated.json

### Item 2 — direction & labels (fix labels, not reasons)
- xoi0014 name -> Personal equipment
- xoi0014 question -> For your preferred way of living, where do you stand on personal equipment — the gear of daily life generally, not mobility equipment specifically?
- xoi0014 hovertip issue aligned

### Item 5 — statistic presentation
- xoi0016:protected-free-time statistic revised
- xoi0020:solitary statistic revised
- xoi0020 undated CivicScience leg dropped (no n/date in secondary summary)
- xoi0029:cultivated statistic revised
- xoi0037:passive-first identical statistic cross-referenced to xoi0018:specialize

### Item 7 — additions/retirements accepted as flagged
- Oikos 20 added third reasons accepted (already integrated; floor of two exceeded by design, not held)

### Item 8 — disclosed proxies confirmed
- Oikos prevalence proxies kept as honestly labelled (eldercare 14.0% ATUS 2023-24, dog ownership 43.7% AVMA 2026 dogs-only, pet-free 41.4% by subtraction, parenthood importance); staying-put corrected 75%/73% (50+, 2024) confirmed; Brazilian passive-cooling figure stays rejected

## Theorica — theoricapades-integrated.json

### Item 2 — direction & labels (fix labels, not reasons)
- xth0005:epistemic-anti-realism label -> Embodied / nominalist anti-realism

### Item 4 — overlapping topics kept as deliberate layering, wording differentiated
- xth0006 question -> Is infinity a thing, or just a direction? (Working actual infinity is the instrumental layer — infinity used as a completed object in practice; actual infinity is the ontological claim.)
- xth0001 question -> What is mathematics, at bottom — how strongly does each of these schools speak to you? (Discovered-vs-invented and revisability are the neighbouring layers of the same ground.)

### Item 5 — statistic presentation
- xth0048:sterile-over-abstraction statistic revised
- xth0006:working-actual-infinity statistic revised
- Theorica corrections confirmed (Johnson & Steinerberger sample size dropped, MSC 529 -> 6,022 five-digit codes, Fowler 81%->56%, HERI aggregate, Lamport/Bergman and Grossman reuse in different roles cross-referenced, unrefereed 2026 solution claims omitted, 'officially declared solved' wording kept)
- xth0035:unique-true-universe-v identical statistic cross-referenced to xth0034:many-mathematics
- xth0035:full-set-theoretic-multiverse identical statistic cross-referenced to xth0034:many-mathematics
- xth0010:shocking-twist-of-insight statistic revised
- xth0010:effortless-inevitability statistic revised
- xth0010:elementary-accessibility statistic revised
- xth0010:deep-structural-unity statistic revised
- xth0010 five-pole Johnson & Steinerberger proxy recorded once, cross-referenced on four poles

### Item 6 — already-met move triggers sharpened to next unmet condition
- xth0067:classical-core-algebra-and-geometry move sharpened: a mainstream theorem beyond André–Oort whose only known proof is model-theoretic, with classical attempts stalled for a decade — André–Oort itself no longer counts, the o-minimal proof having landed (Pila–Shankar–Tsimerman, 2021); the next unmet case is a translation-only success classical geometry cannot re-derive.

### Item 7 — additions/retirements accepted as flagged
- Theorica retire+new replacement pairs accepted as integrated (Hardy 317, Tegmark no-free-parameters, stable homotopy to dimension 90, partitions of unity, and the other flagged pairs); duplicates stay retired

## Sage — sagecapades-integrated.json

### Item 2 — direction & labels (fix labels, not reasons)
- xsa0050 question -> Which model would you set up for your family — parents and grown relatives first, kids where the model's terms allow?
- xsa0006 name -> Best model for images (and media)
- xsa0006 question -> Which model do you use for images — and what do you do about video, now that not every chatbot still makes it?
- xsa0039 question -> Is the top tier — the roughly $100–$500-a-month rungs above the $20 standard — ever worth it?

### Item 5 — statistic presentation
- Sage dated snapshots accepted with date in sentence (leaderboards, user counts, pricing); pole-specific statistic swaps confirmed (tool/companion, all-day, Claude writing, ChatGPT coding, responsibility FLI grades, health HealthBench, let-model router); reach/capability proxies kept only as labelled proxies; vendor-commissioned privacy surveys kept with Pew/Stanford as independent anchors
- xsa0009:per-use identical statistic cross-referenced to xsa0009:free-only
- xsa0011:per-use identical statistic cross-referenced to xsa0009:free-only
- xsa0039:never identical statistic cross-referenced to xsa0039:worth-it
- xsa0014:both identical statistic cross-referenced to xsa0014:chat-only
- xsa0035:cheaper identical statistic cross-referenced to xsa0002:deepseek
- xsa0046:chatgpt identical statistic cross-referenced to xsa0001:chatgpt
- xsa0050:chatgpt identical statistic cross-referenced to xsa0001:chatgpt
- xsa0050:gemini identical statistic cross-referenced to xsa0046:gemini
- xsa0009:free-only marked topic-level (recorded once)
- xsa0039:worth-it marked topic-level (recorded once)
- xsa0014:chat-only marked topic-level (recorded once)

### Item 6 — already-met move triggers sharpened to next unmet condition
- xsa0030:locked-in move sharpened: a structured, one-click export that genuinely moves history, memory and setup to a rival — partial memory/chat import (arrived since Mar 2026) does not count; the unmet condition is the structured whole.
- xsa0016:would move sharpened: a one-click local installer that genuinely just works with a capable model on ordinary hardware, no terminal and no model-hunting — one-command installs for the already-technical, now mainstream, do not count.
- xsa0019:doesnt-matter move sharpened: a case where a model's home country concretely caused a data problem for users like me, in a service I actually use — hosted-service bans and exposure abroad have occurred; the unmet condition is it reaching my own data.
- xsa0019:policy-only move sharpened: a policy identical on paper but enforced differently because of the country behind it, in a case that touches ordinary users rather than only state-level disputes.
- xsa0017:llama move sharpened: a Llama release that falls well behind the other open models, or a licence tightening — with no Llama release since Apr 2025, the unmet condition is a current release to judge at all.
- xsa0017:deepseek move sharpened: an open model that clearly beats DeepSeek on capability at comparable openness, weights and licence both — a hosted-only lead does not count.
- xsa0025:chatgpt move sharpened: a rival overtaking ChatGPT on overall trust among the users who have tried both, on reach as well as head-to-head preference — a head-to-head preference lead alone (Claude 59–41, Zou 2026) does not count while reach still leads.
- xsa0041:xai move sharpened: a further xAI decision, after the Jul 2025 incidents and the Ofcom investigation, that shows speed has overridden user safety or honesty — the pattern repeating under scrutiny, not the first occurrence.

### Item 7 — additions/retirements accepted as flagged
- Sage additions/retirements accepted as integrated (ChatGPT native-video reason retired on Sora discontinuation; inverted Gemini-free/Claude-free reasons corrected in holder voice)

### Batch 3 geometry — NOT implemented (separate ruling)
- xsa0017 Best-open pole set (Kimi/GLM poles, Llama staleness) NOT changed — Sage Best-open is batch-3 geometry, separate ruling

## Chem — chemcapades-integrated.json

### Item 4 — overlapping topics kept as deliberate layering, wording differentiated
- xch0002 question -> When a chemist draws a line between two atoms, are they depicting a physical feature of the universe, an emergent structural pattern, or a pedagogical shorthand? (Whether the molecule itself is real, model or pattern is the neighbouring layer.)
- xch0006 question -> What is a molecule, really — real entity, useful model, or emergent pattern? (Whether the bond line depicts, patterns or abbreviates is the neighbouring layer.)
- xch0015 question -> Is chemistry an autonomous creative powerhouse, the central hub of all sciences, or increasingly a service provider to neighboring fields? (What its highest mission is, is the neighbouring layer.)
- xch0076 question -> What defines chemistry's highest mission — inventing molecules that never existed, uncovering general laws of reactivity, measuring matter with precision, or transforming raw feedstocks at scale? (What chemistry is, is the neighbouring layer.)

### Item 5 — statistic presentation
- xch0018:discovery-that-scales statistic revised
- xch0018:process-scale-up-realism statistic revised
- xch0023:rebrand-around-green-and-bio-inspired-identity statistic revised
- xch0023 rebrand proxy dropped to exact marker (survey date unverified; undated dropped)
- xch0038:robust-inorganic-zeolites-and-oxides statistic revised
- xch0038 zeolite market-research tonnage dropped to exact marker (unnamed, undated estimate; no peer-reviewed/USGS figure verified)
- xch0076:measuring-composition statistic revised
- xch0076 measuring-composition unnamed vendor market estimate dropped to exact marker (source not named)
- xch0015:the-creative-inventive-science statistic revised
- xch0076:creating-new-matter statistic revised
- xch0072:ambient-liquid-and-operando-reality statistic revised
- Chem corrections confirmed (water definition-dependent disclosed wording kept, Gross 5 K and benzene ASE 53.4 dropped unverified, group-3 IUPAC wording, left-step 2,2,8, HBr OpenStax canonical, Davies & Evans 1,059 kJ/mol, Mayr 2025 snapshot, RSC 84% kept, lab-safety C&EN 2,375, sustainability scope, EU feedstock 5.5%); weak proxies kept only where dated, denominator-stated and source-named (PDB, HMDB/instrument, branch output/workforce, Farid model, FOS/J&J demonstrations, De Bon shared, covalent-drug definition-dependent, SGC thresholds, PLA/PHA softening); QTAIM/calibrated-heuristic exact no-statistic markers kept, proxies not admitted; phenylalanine and Flex-Cat secondary-source figures kept only as labelled secondary summaries

### Item 7 — additions/retirements accepted as flagged
- Chem overlapping reason pairs stay differentiated, not retired (ammonia, phenotypic, cyanosulfidic, supply); corrupted-token restoration 'explains' confirmed

### Batch 3 geometry — NOT implemented (separate ruling)
- Chem single/bipolar poles (xch0001, xch0045, xch0047, xch0063, xch0075) NOT restructured — batch-3 geometry

## Praxi — praxicapades-integrated.json

### Item 5 — statistic presentation
- xpr0035:physics-structured-dictionaries statistic revised
- xpr0036:formulate-convex-only statistic revised
- xpr0040:optimal-transport-wasserstein statistic revised
- xpr0047:exact-gp-kriging statistic revised
- xpr0061:layered-grammar-of-graphics statistic revised
- xpr0028:algorithmic-blackbox-prediction statistic revised
- xpr0038:model-free-deep-rl statistic revised
- xpr0006:neural-operators-ai-surrogates identical statistic cross-referenced to xpr0004:inductive-data-driven-surrogates
- xpr0038:model-based-optimal-control identical statistic cross-referenced to xpr0029:optimal-decision-control
- xpr0067:end-to-end-scripted-pipelines identical statistic cross-referenced to xpr0027:broken

### Item 8 — disclosed proxies confirmed
- Praxi disclosed proxies accepted as labelled (flagship-method scale/citations measure footprint, not allegiance); mismatched figure on xpr0075 stays labelled counter-evidence; no deeper hunts; 63 exact no-statistic markers kept

### Batch 3 geometry — NOT implemented (separate ruling)
- Praxi Levins trilemma, monopole topics (xpr0033/34/45/56/67) and xpr0069 crossed axes NOT restructured — batch-3 geometry

## Flex — flexcapades-integrated.json

### Item 2 — direction & labels (fix labels, not reasons)
- xfl0029 question -> Skin after skin, and counting. What should the next one be — another map of positions, another map of play, or is it time to stop adding skins?

### Item 5 — statistic presentation
- xfl0020:straight-to-map statistic revised
- xfl0020 undated company-reported traffic figure dropped to exact marker (undated dropped)
- xfl0023:hosted-here statistic revised
- xfl0023 undated Atlassian/TechValidate figure dropped to exact marker (undated dropped)
- xfl0003:one-number-is-enough identical statistic cross-referenced to xfl0003:two-lines-one-puck-each
- xfl0007:lower-wins identical statistic cross-referenced to xfl0005:cross-play
- xfl0008:finding-the-fight identical statistic cross-referenced to xfl0005:circle-minus-indaba
- xfl0009:special-nights identical statistic cross-referenced to xfl0009:every-time
- xfl0009:dont-use identical statistic cross-referenced to xfl0009:every-time
- xfl0012:before identical statistic cross-referenced to xfl0012:after
- xfl0031:signals-only identical statistic cross-referenced to xfl0031:live-timer-and-guide
- xfl0017:by-person identical statistic cross-referenced to xfl0017:by-topic
- xfl0018:private-by-default identical statistic cross-referenced to xfl0017:by-topic
- xfl0021:guide-first identical statistic cross-referenced to xfl0021:three-steps
- xfl0022:cover-to-cover identical statistic cross-referenced to xfl0021:three-steps
- xfl0022:look-it-up identical statistic cross-referenced to xfl0021:three-steps
- xfl0032:browse-to-learn identical statistic cross-referenced to xfl0032:compare-right-away
- xfl0028:more-control identical statistic cross-referenced to xfl0017:by-topic
- xfl0003:two-lines-one-puck-each marked topic-level (recorded once)
- xfl0009:every-time marked topic-level (recorded once)
- xfl0012:after marked topic-level (recorded once)
- xfl0031:live-timer-and-guide marked topic-level (recorded once)
- xfl0017:by-topic marked topic-level (recorded once)
- xfl0021:three-steps marked topic-level (recorded once)
- xfl0032:compare-right-away marked topic-level (recorded once)

### Batch 3 geometry — NOT implemented (separate ruling)
- Flex guide-version fork (xfl0024) and civilizational-octad homing (xfl0027) NOT changed — batch-3 geometry / owner's separate call

## Push (parent serializes; nothing pushed by this preparation)

Re-fetch both heads before pushing; if main moved on any of these seven skins, rebuild onto the fresh copy (D011). Each integrated JSON goes to all copies (FlexCapades app/hosted/qa + capades-skins root), byte-identical, with this record filed beside the grounding records; then YoBiche validation. Deploy remains Jason's pull.
