# Appropriateness scans — all skins other than Nous

2026-12-16 21:19–21:22 CST. Jason agreed to start the scans while the Nous
grounding pass finishes: automated recommendation batches with named owners,
not topic-by-topic decisions.

## Method and limits

Six parallel first-pass scans covered the 26 skins other than Nouscapades,
1,880 topics total, from current `origin/main` skin inventories (topic name,
category, question, hovertip issue, poles, pole text, widget, type). The Nous
pilot test was applied: flag only where a coherent common position has no
home, one rating predictably means different stances, descriptive/normative
or subject switches change the meaning, a duplicate double-counts a stance, a
false spectrum forces compatible poles onto one line, independent questions
are conflated, the widget cannot express the position, or subject/anchors are
missing. Mere approximation and nuance reasons can carry were not flagged.

This is a first pass, not a repair authorization. Reason lists were not
exhaustively audited and may already anchor some subjects or seats; each batch
owner validates flags against the full skin and reasons before any repair
batch is proposed for implementation. No skin files were edited.

Headline: **1,324 sound / 556 flagged (29.6%)**. The Nous pilot found 33%
flagged overall, concentrated in later additions; the same accretion pattern
is visible here, sharpest in Forescapades and Poliscapades, mildest in
Questcapades and Dancecapades.

## Per-skin results

| Skin | Topics | Sound | Flagged | % flagged | Batch / owner |
|---|---:|---:|---:|---:|---|
| Sexcapades | 370 | 260 | 110 | 29.7 | 1 / Clawdia |
| Forescapades | 118 | 51 | 67 | 56.8 | 2 / Gemineigh |
| Poliscapades | 111 | 61 | 50 | 45.0 | 2 / Gemineigh |
| Questcapades | 82 | 69 | 13 | 15.9 | 2 / Gemineigh |
| Dancecapades | 85 | 73 | 12 | 14.1 | 3 / Chatterine-Work |
| Simulcapades | 80 | 65 | 15 | 18.8 | 3 / Chatterine-Work |
| Chemcapades | 76 | 58 | 18 | 23.7 | 3 / Chatterine-Work |
| Praxicapades | 75 | 61 | 14 | 18.7 | 3 / Chatterine-Work |
| Theoricapades | 74 | 58 | 16 | 21.6 | 4 / Chatterine/Steward |
| Expericapades | 73 | 57 | 16 | 21.9 | 4 / Chatterine/Steward |
| Mattercapades | 72 | 55 | 17 | 23.6 | 4 / Chatterine/Steward |
| Quantacapades | 70 | 53 | 17 | 24.3 | 4 / Chatterine/Steward |
| Meta-IndabaCapades | 57 | 43 | 14 | 24.6 | 5 / Gemineigh-PC |
| SageCapades | 54 | 32 | 22 | 40.7 | 5 / Gemineigh-PC |
| DiscourseCapades | 51 | 36 | 15 | 29.4 | 5 / Gemineigh-PC |
| Aesthcapades | 50 | 32 | 18 | 36.0 | 5 / Gemineigh-PC |
| Biocapades | 46 | 28 | 18 | 39.1 | 5 / Gemineigh-PC |
| Dharmacapades | 43 | 25 | 18 | 41.9 | 5 / Gemineigh-PC |
| Linguacapades | 40 | 29 | 11 | 27.5 | 6 / YoBiche |
| Techcapades | 40 | 31 | 9 | 22.5 | 6 / YoBiche |
| Oikos | 40 | 31 | 9 | 22.5 | 6 / YoBiche |
| Trip | 40 | 27 | 13 | 32.5 | 6 / YoBiche |
| Vocapades | 39 | 27 | 12 | 30.8 | 6 / YoBiche |
| Fastcapades | 33 | 22 | 11 | 33.3 | 6 / YoBiche |
| Flexcapades | 32 | 21 | 11 | 34.4 | 6 / YoBiche |
| Philoscapades | 29 | 19 | 10 | 34.5 | 6 / YoBiche |

## Recommendation batches

Every flagged topic is tabled in its batch report with ID, name, primary
class, one-line defect, recommended repair, and batch:

- Batch 1, Sex, owner Clawdia:
  `2026-12-16-appropriateness-scan-batch1-sex.md`
- Batch 2, Fores/Polis/Quest, owner Gemineigh:
  `2026-12-16-appropriateness-scan-batch2-fores-polis-quest.md`
- Batch 3, Dance/Simul/Chem/Praxi, owner Chatterine-Work:
  `2026-12-16-appropriateness-scan-batch3-dance-simul-chem-praxi.md`
- Batch 4, Theorica/Experi/Matter/Quanta, owner Chatterine/Steward:
  `2026-12-16-appropriateness-scan-batch4-theorica-experi-matter-quanta.md`
- Batch 5, Meta/Sage/Discourse/Aesth/Bio/Dharma, owner Gemineigh-PC:
  `2026-12-16-appropriateness-scan-batch5-meta-sage-discourse-aesth-bio-dharma.md`
- Batch 6, Lingua/Tech/Oikos/Trip/Voca/Fast/Flex/Philos, owner YoBiche:
  `2026-12-16-appropriateness-scan-batch6-lingua-tech-oikos-trip-voca-fast-flex-philos.md`

Repairs are grouped the same way in every batch:

- **A mechanical/editorial:** wording, anchors, renames; ratings carry only
  where meaning is unchanged.
- **B re-pole/widget:** delete meta/combination poles, un-nest poles, convert
  allocation to independent sliders where both-high is real, add missing-home
  poles, separate direction/seat arms.
- **C split/merge/retire/add:** duplicates and umbrellas retired or merged,
  bundled questions split, genuine coverage gaps added.
- **D Jason substantive:** scope and boundary rulings only — for example Fores
  none/atheist homes, Sex anchoring and fantasy-vs-actual intent, Flex
  analytics and forgotten-octad topics, Sage brand universe, Simul scope.
  These come to Jason as one plain batch per owner, never topic by topic.

## Standing migration rule

Any meaning-changing repair archives the old rating; split, merged, retired,
and re-poled topics start unrated; ratings are never invented, averaged, or
inferred from sibling topics; undo restores the pre-change skin and profile
export. Direction is never contracted; missing means no position.

## Next step

Each owner validates their flags against full skin text and reason lists,
drops flags the reasons already cure, and returns one consolidated A–D
recommendation batch. YoBiche coordinates and brings Jason only the D items
and the batch-level go/no-go, biggest first. No implementation is authorized
by the scans alone.
