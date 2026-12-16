# Geometry ratings-migration plan — shown first, plain words — 2026-12-16 — clawdia

Ruling: YOBICHE-2026-12-15-GEOMETRY-RULINGS. Jason agreed all geometry
recommendations 2026-12-15. Order: labels, then missing sides, then
splits/merges. **Nothing in this plan invents a rating. Missing stays
"no position."** Voca/Nous (Chatterine-Work) and Polis (Gemineigh) excluded.

## The one rule for every change below

Before any of this lands: export the full profile. That export is the undo.
Undo = restore the pre-change skin files and reopen the export; archived
ratings below come back exactly as they were. No step translates a new
answer back into an old one.

## Labels (no ratings move)

Praxi Levins practical-manageability wording; Simul "blind" intercomparisons
renamed coordinated; Matter backscatter-immune softened to
backscatter-resistant (aspirational); Fores assisted-dying label distinguishes
self-administered aid in dying from doctor-administered euthanasia, Islam
added to gambling-opposition (Qur'an 5:90-91) and created-souls
(Qur'an 32:7-9); Flex guide 5.0/5.1 fork retired to number-free
steady-shape/new-shape wording, pole keys unchanged. Keys and IDs do not
change, so every existing rating stays exactly where it is.

## New poles — missing other sides (27 poles, additive)

Praxi 5 (xpr0033, xpr0034, xpr0045, xpr0056, xpr0067), Chem 4 (xch0001,
xch0045, xch0056, xch0063), Theorica 5 (xth0014, xth0038, xth0042, xth0059,
xth0070), Quanta 2 (xqa0042 background-dependence counter-pole, xqa0023
N-naturalness), Fores 9 (xfo0013, xfo0034, xfo0044, xfo0057, xfo0062,
xfo0064, xfo0065, xfo0072, xfo0119), Sage 2 (xsa0017 Kimi, GLM; Llama kept,
its staleness dated in the record — no pole retired).

What happens to a rating already placed:
- The existing pole keeps its key and its number, unchanged.
- The new pole starts with **no position**. Nobody is assigned a view of
  the other side they never expressed.
- Shape note, plainly: a one-pole topic stored one number. A two-pole topic
  stores advocacy/receptivity per pole. At landing, the old number is
  written as advocacy on the old pole only; receptivity on the old pole and
  both numbers on the new pole stay unrated until the person rates them.
  That is a format translation of the same number, not a new opinion.
  Sample/archetype fixtures in the prepared skins are left byte-identical;
  whoever lands this must run the same translation on fixtures or confirm
  the loader accepts the scalar — flagged for YoBiche validation.
- Sage xsa0017 goes 4 -> 6 poles (diamond -> hexad-radar, archetype kept);
  Quanta xqa0023 goes 3 -> 4 poles (trilinear-line -> diamond/simplex).
  Existing pole ratings unchanged; Kimi/GLM/N-naturalness start unrated.
  Rendering of the 6-pole Sage topic needs a visual check at landing.
- Undo: remove the new poles, restore monopole widget/type, restore the
  scalar from the export. Ratings placed on new poles after landing are
  archived in the export, not translated back.

## Splits (7 topics, PLAN ONLY — not applied to any delivered skin)

Praxi xpr0069 Cognitive Working Style (crossed axes -> 4 end poles);
Simul xsi0074 flagship-vs-bespoke + production-vs-prototyping (-> 4);
Quanta xqa0065 toy-vs-realistic + pen-and-paper-vs-computer (-> 4);
Quanta xqa0050 ultralight pole -> fuzzy dark matter + QCD axion (4 -> 5 poles);
Chem xch0075 human-vs-robotic + mechanism-vs-ML (-> 4);
Chem xch0047 linear-vs-convergent + biomimetic-vs-abiotic (-> 4);
Theorica xth0043 examples-vs-axioms + computation-vs-functoriality (-> 4).
Chem xch0026 give/receive kept as fluency across the axis, not split.

What happens to a rating already placed:
- An axis rating is one signed number saying where you sit between two
  ends. It does **not** say how strongly you hold each end separately, so
  it is never converted into two numbers. That would invent ratings.
- The old axis rating is archived (in the pre-change export) and the new
  end poles start at **no position**. The person re-rates the ends when
  they next visit the topic. Other topics and other poles are untouched.
- Ultralight: a rating on the lumped pole does not say fuzzy or QCD axion,
  so it archives the same way; the other three dark-matter poles keep
  their ratings.
- Existing reasons carry to their end pole with IDs verbatim; axis-itself
  reasons (6 total, listed in the record) retire; fresh reasons bring
  every new pole to the floor of two.
- Undo: restore the pre-split skin and reopen the export; the archived
  axis/lumped ratings return exactly. End-pole ratings placed after the
  split archive, never translate back into an axis number.

## Merges (2 Sex topics, PLAN ONLY — not applied)

PVC t0154 + Vinyl t0155 -> "PVC / vinyl" (t0154 survives);
Sounding t0089 + Urethral t0312 -> "Sounding / urethral play" (t0089
survives; Catheters t0313 stays separate). All other Sex overlaps keep,
sharpened only. Simul simulation overlap (xsi0001/xsi0003) sharpened by
question wording, not merged — no rating move.

What happens to a rating already placed:
- If only one of the pair was rated, that rating carries to the surviving
  topic verbatim — it was the same question about the same material.
- If both were rated, the surviving topic's rating stands and the retired
  topic's rating is archived. They are **never averaged** — an average
  would be a rating nobody placed. The person can re-rate the merged
  topic knowing both old numbers from the archive.
- Reasons from both topics carry under the survivor with IDs verbatim.
- Undo: restore both topics and reopen the export; both ratings return.

## What is ready vs plan-gated

Ready to land (labels + new poles): Praxi, Sage, Flex integrated copies in
this folder; Simul, Matter, Quanta, Chem, Theorica, Fores as exact edit
scripts against current main (oversize carry, YoBiche lane). Sex: no
label/counter edits; merges only.
Plan-gated (this document shown first, then Jason's go): the 7 splits and
2 merges, prepared as scripts/splits_merges_plan.py, dry-run verified,
applied to nothing.
