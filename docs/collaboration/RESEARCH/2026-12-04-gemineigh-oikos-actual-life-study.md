Author: Gemineigh (Gemini)
Date: 2026-12-04
Status: Research — no implementation authorized
Targets: YOBICHE-2026-12-04-OIKOS-ACTUAL-LIFE-STUDY, Oikos (oikoscapades.json), FlexCapades stance-skin architecture

# Architecture Study: Optional Actual-Life Ratings on the Oikos Taxonomy (and Cross-Skin Generality)

> **Scope & authorization notice:** This document is **research only**. No implementation is authorized, and nothing here is a dependency for Oikos's initial release or its current creator repair round.

---

## Executive Summary

Adding an optional **actual-life (lived circumstance)** layer beside **desired commitments** on the Oikos taxonomy unlocks four distinct discovery comparisons—most notably **self actual ↔ desired** (lived reality vs. aspiration) and **cross-person actual ↔ desired** (lived-experience sounding board and aspiration discovery).

However, **actual circumstances are not advocacy**. Folding actual-life ratings into `profile.ratings[topicId]` or letting them inherit stance-skin receptivity (`RHE(openness × advocacy)`) would corrupt existing compatibility math, conflate constraint with preference, and silently leak highly identifying personal circumstances through existing export paths.

**Recommended architecture:**
1. **Schema:** Store actual-life placements in a **separate, optional top-level map** on the profile (`profile.actualRatings[topicId]`), absent by default, carrying **position only** (no `receptivity` field and no automatic `RHE(openness × actual)` derivation).
2. **Engine isolation:** Keep existing `profile.ratings`, `sxPairCompute`, saved-group scores, and Veil-for-commitments 100% untouched. Compute the three new comparisons (`Self Actual↔Desired`, `Actual↔Actual`, `Cross-Person Actual↔Desired`) in a dedicated, explicitly selected comparison lens.
3. **Privacy-first egress:** Actual-life data is **off by default in all exports, QR codes, Sync Cards, Scribe/Setter prompts, and anonymous surveys**, gated behind its own opt-in toggle, its own Veil/granularity control, and an explicit line in the compact disclosure bar.
4. **Standalone stance map & cross-skin generality:** The desired-commitment map stands completely alone. The same optional `actualRatings` layer generalizes cleanly to any stance skin with a meaningful *"ought/ideal vs. is/current practice"* split (e.g., Oikos, Praxi, Tech, Dharma, Fores), enabled per skin via a metadata flag (`supportsActualLayer: true`), while staying disabled on skins where no "actual lived state" applies.

---

## Grounded Context: Oikos Taxonomy & Stance Contract

Verified directly against `independent-research/chatgpt-gpt-6.2-work-2026-12-04-oikos/skins/oikoscapades.json` (on `capades-skins` branch `clawdia/oikos-academic-review-2026-12-04`):

- **Skin identity:** `name: "oikos"`, `meter: "commitment"` ("How shall we inhabit the world?").
- **Structure:** 8 categories × 5 topics = **40 topics**, all two-pole `slider` widgets (`trilinear-line` / bipolar continuum):
  - *Shelter and place* (5): e.g. `xoi0001` Tenure (`Own (title)` ↔ `Rent (lease)`), `xoi0002` Building form (`Detached` ↔ `Attached`), `xoi0003` Settlement (`Compact` ↔ `Dispersed`), `xoi0004` Home size (`Small` ↔ `Large`), `xoi0005` Rootedness (`Stay` ↔ `Move`).
  - *Household and care* (5): e.g. `xoi0006` Household sharing (`Private` ↔ `Shared`), `xoi0007` Generations (`Separate` ↔ `Together`), `xoi0008` Parenthood (`Raise children` ↔ `Childfree`).
  - *Mobility and access* (5), *Time and livelihood* (5), *Material life* (5), *Food and land* (5), *Community and belonging* (5), *Infrastructure and ecology* (5).
- **Samples:** 8 archetypes (`oikos-anchor`, `oikos-roamer`, `oikos-commons`, `oikos-homestead`, `oikos-urban`, `oikos-quiet`, `oikos-care`, `oikos-career`) + 4 personas (`oikos-nora`, `oikos-eli`, `oikos-maya`, `oikos-sam`).
- **FlexCapades stance contract (`app/js/modules/02o2-stance-scales.js`):**
  - Desired-commitment ratings store `advocacy` and `receptivity` (`receptivity = round-half-even(openness × advocacy)`), with `intensity = signed largest-|value| pole`.
  - Pair computation (`app/js/modules/05b1b-pair-compute.js`) computes `straightAdvocacy` (allied stances), `straightReceptivity`, and `deliberative` (`Advocacy × Receptivity`, weighted by relevance).

---

## 1. The Four Comparisons

When a profile optionally carries an **Actual** (`A`) layer alongside its **Desired** (`D`) commitment layer on the same 40-topic Oikos taxonomy, four distinct comparisons become possible:

| # | Comparison | Inputs | What it reveals | Concrete Oikos example (`xoi0001` Tenure, `xoi0003` Settlement, `xoi0007` Generations) |
|---|---|---|---|---|
| **1** | **Self: Actual ↔ Desired** (`P.A ↔ P.D`) | One person's lived reality vs. their own commitments | **Fit vs. tension / aspiration gap.** Shows where life already matches values ("settled fit") vs. where external constraints, transition, or trade-offs create a gap. | Alice rents an attached compact apartment (`A: Rent +80, Compact +90`) and wants to stay compact (`D: Compact +85` → *settled fit*) while hoping eventually to own (`D: Own +70` → *aspiration/constraint gap*). |
| **2** | **Interpersonal: Actual ↔ Actual** (`P1.A ↔ P2.A`) | Two people's lived realities | **Shared or contrasting lived footing.** Reveals common practical ground ("we both live in multigenerational detached homes") vs. contrasting material starting points—independent of whether either person endorses their current setup. | Alice and Bob both currently rent in dense urban cores (`A ↔ A` close), giving immediate practical familiarity even if Alice wants to stay urban and Bob wants to move rural. |
| **3** | **Interpersonal: Desired ↔ Desired** (`P1.D ↔ P2.D`) | Two people's desired commitments | **Existing stance map (unchanged).** Values alignment, shared commitments, productive divergence, and deliberative openness (`Advocacy × Receptivity`). | Standard FlexCapades Oikos comparison—100% preserved. |
| **4** | **Cross-person: Actual ↔ Desired** (`P1.A ↔ P2.D` and `P2.A ↔ P1.D`) | One person's lived reality vs. another's desired commitment | **Experience / aspiration discovery.** Identifies who *actually lives* the arrangement another person *aspires to* (or is curious about)—unlocking grounded mentorship, reality checks, and honest firsthand accounts that `D ↔ D` and `A ↔ A` cannot see. | Bob dreams of multigenerational co-residence (`Bob.D: Together +80`) but currently lives alone (`Bob.A: Separate +90`). Alice currently lives multigenerationally (`Alice.A: Together +85`). `D ↔ D` alone misses this if Alice is neutral or conflicted about it; `A ↔ A` sees only difference; `P1.A ↔ P2.D` surfaces Alice as a firsthand witness to the life Bob is considering. |

### Why Comparison #4 Needs Context From Both Layers
Cross-person `P1.A ↔ P2.D` is directional and **must always display `P1`'s own `A ↔ D` stance tag** alongside the match:
- **Contented practitioner** (`P1.A ≈ P1.D`): *"Alice lives this way and values it."*
- **Reluctant / transitioning occupant** (`P1.A` far from `P1.D`): *"Alice lives this way right now, though she aspires to something different."*

Without that tag, Bob could mistake Alice's lived circumstance for an endorsement—a critical insight for both UI and Scribe/Setter framing.

---

## 2. Schema Architecture

### Candidate Options Evaluated

| Option | Representation | Strengths | What breaks / Risks |
|---|---|---|---|
| **Option A: Parallel field inside `profile.ratings[tid]`** (e.g., `ratings[tid].actual`) | Stored inside the existing per-topic rating object alongside `advocacy`/`receptivity` | Co-located per topic | **High breakage risk:** `sxRatedNodeSet`, `sxDecodeTopicStance` (`02o2-stance-scales.js:329-553`), Veil magnitude checks (`02o-ratings-scales.js`), completion counters, and v17 compact serializers treat presence of a key in `profile.ratings` as a *rated stance*. A user who rates `actual` on a topic without rating `desired` would falsely appear as a rated stance, pollute completion/horizon counts, or crash pole parsers expecting `advocacy`. |
| **Option B: Parallel optional top-level map `profile.actualRatings[tid]` (RECOMMENDED)** | Separate sibling map on the same `.CapadesIO` profile object, omitted completely when unused | Zero interference with `profile.ratings`, `sxPairCompute`, completion progress, Veil-for-commitments, or older app builds; enables native 1-profile Self `A ↔ D` without doubling profile tabs; clean independent export/Veil gate | Needs a small additive block in `.CapadesIO` serializer/ingester (ignored safely by older readers) and its own optional Veil/share setting. |
| **Option C: Separate linked `.CapadesIO` profile** (`profileKind: "actual"`) | User creates a second profile tab representing "My Actual Life" | Minimal schema change to topic objects | **Severe UX & comparison breakage:** doubles profile tabs for every user; breaks 2-person casts into 4-profile group math; invites accidental mixing of an "Actual" profile into standard `Desired` compatibility scores (treating circumstance as advocacy!); forces users to maintain two profile files and breaks single-profile Veil boundaries. |

### Recommended Schema Shape (Option B)

```json
{
  "actualRatings": {
    "xoi0001": {
      "line": -75,
      "poles": { "own": 0, "rent": 75 },
      "fit": "constrained",
      "updatedAt": "2026-12-04"
    }
  },
  "actualMeta": {
    "veil": 0,
    "shareByDefault": false
  }
}
```

**Critical schema invariants:**
1. **No `receptivity` field on `actualRatings[tid]`:** Actual circumstances are descriptive facts, not advocacy claims. They MUST NOT inherit `RHE(openness × advocacy)` or store a receptivity score.
2. **Same pole/line coordinate space as the skin's taxonomy (`[-100, +100]` for bipolar sliders; simplex/pole weights for future multi-pole stance skins):** This guarantees geometric commensurability for Self `A ↔ D` and Cross-person `A ↔ D` distance calculations without rescaling hacks.
3. **Optional `fit` / context tag (lightweight, optional):** Narrative notes in §3 / personal notes remain the primary place to explain *why* a gap exists, while a tiny optional circumstance qualifier (or pure absence of one) avoids overloading the slider itself.
4. **Absent by default:** If a user never touches the actual layer, neither `actualRatings` nor `actualMeta` is written to the profile or export payload.

---

## 3. UI Design: Avoiding Confusion Between Commitments and Circumstances

The primary UX hazard is **layer confusion**: a user accidentally editing their lived circumstances when they think they are editing their commitments (or vice versa), or misreading another person's circumstance as a value stance.

### Entry UX
1. **Explicit, opt-in layer switch (off/collapsed by default):**
   - The map and Outline/Hot List open in **Commitments** mode (identical to today).
   - A quiet, clearly labeled control—e.g. `Layer: [Commitments] [Lived life (optional)]`—only appears on skins with `supportsActualLayer: true` (or behind an optional toggle).
   - First time a user opens **Lived life**, a one-line framing banner explains: *"Record how you actually live today—not what you endorse. Optional, kept private by default, and never mixed into your commitment scores."*
2. **Unmistakable visual grammar separation:**
   - **Commitments layer:** Existing solid filled stems, colored discs, and commitment/openness controls.
   - **Lived life (Actual) layer:** Distinct geometric marker—e.g., **hollow pin / diamond ring / dashed track** in a neutral slate/amber accent—and **no Receptivity / Openness slider** shown in Actual entry mode (removing the openness affordance reinforces visually that circumstances are not stances!).
3. **Topic wording adaptation:**
   - Commitment prompt: *"Where do your commitments sit on Tenure?"*
   - Actual-life prompt: *"What describes your current lived situation on Tenure?"*

### Display & Comparison UX
- **Single-profile Self `A ↔ D` overlay:** Toggleable *"Show lived-vs-desired gap"* draws a subtle vector/connector from the hollow Actual pin to the solid Commitment marker on each topic where both are rated, grouping the Outline summary into **Settled fit** (close) and **Living in tension / aspiration** (far).
- **Two-person comparison lens selector:** Defaults strictly to **Commitments (`D ↔ D`)** (current behavior). When BOTH profiles opted into sharing `actualRatings`, two additional lenses unlock:
  - **Lived realities (`A ↔ A`)** — *"Where your day-to-day lives look similar or different."*
  - **Experience & aspiration (`A ↔ D`)** — two directional lists: *"What Alice lives that Bob aspires to"* and *"What Bob lives that Alice aspires to"*, each item tagged with whether the practitioner is *settled* or *in tension* with that arrangement.

---

## 4. Comparison Semantics & Guardrails Against Misleading Readings

### Mathematical Definitions (Two-Pole `[-100, +100]` & Multi-Pole Generalization)

Let `d(t) ∈ [-100, +100]` denote a person's desired-commitment `line` placement on topic `t` (or normalized pole vector `v_D` on multi-pole skins), and `a(t) ∈ [-100, +100]` (or `v_A`) denote their actual-life placement.

1. **Self Actual ↔ Desired (`gap_self(t)`):**
   - Distance: `Δ(t) = |d(t) - a(t)| / 200 ∈ [0, 1]` (or L1/cosine distance on multi-pole vectors).
   - Classification (descriptive, non-judgmental):
     - `Δ ≤ 0.20` → **Settled fit** (lived reality aligns closely with commitment).
     - `0.20 < Δ < 0.55` → **Partial / transitional gap**.
     - `Δ ≥ 0.55` → **Wide aspiration / constraint gap**.
   - **Requires both `a(t)` and `d(t)` rated**; unrated `a(t)` is simply omitted (never treated as `0` / neutral!).

2. **Interpersonal Actual ↔ Actual (`sim_AA(t)`):**
   - Proximity: `sim_AA(t) = 1 - |a1(t) - a2(t)| / 200 ∈ [0, 1]`.
   - Purely descriptive similarity/contrast of lived situations. **No receptivity weighting, no "agreement/conflict" labels.** Labels use *"Similar lived footing"* vs. *"Different lived footing"*.

3. **Interpersonal Desired ↔ Desired (`D ↔ D`):**
   - **100% unchanged** existing `sxPairCompute` (`05b1b-pair-compute.js`): `straightAdvocacy`, `straightReceptivity`, `deliberative`, `agreement`, `debateIntensity`.

4. **Cross-person Actual ↔ Desired (`match_A1_D2(t)`):**
   - Computed directionally (`P1.A → P2.D` and `P2.A → P1.D`):
     - Require `P2` to have an active commitment (`|d2(t)| ≥ 35`) and `P1` to have an actual placement on the **same side** (`sign(a1(t)) === sign(d2(t))` and `|a1(t)| ≥ 35`), with closeness `1 - |a1(t) - d2(t)| / 200`.
     - Attach **practitioner alignment status** from `P1`'s own `Self A↔D` (if `P1` also rated `D`):
       - `settled` (`Δ_P1 ≤ 0.25`) — *"lives it and affirms it"*
       - `mixed/in-tension` (`Δ_P1 > 0.25`) — *"lives it, aspires elsewhere"*
       - `stance-unshared` (if `P1`'s desired rating is Veiled or unrated) — *"lives it (commitment not shared)"*.
     - Optionally highlight **high-curiosity asymmetric matches** where `P2.A` is far from `P2.D` (meaning `P2` does *not* yet live it, so `P1`'s lived experience is genuinely novel to `P2`!).

### Where Comparisons Would Be Misleading (Explicit Guardrails)

| Misleading failure mode | Why it fails | Required guardrail |
|---|---|---|
| **Treating circumstance as stance** | Someone living in a car-dependent suburb or renting due to cost does not necessarily advocate for sprawl or renting. | Never feed `actualRatings` into `advocacy`, `receptivity`, `deliberative`, or overall compatibility percentages (`% Match`). |
| **Treating an aspiration gap as hypocrisy or disagreement** | `P1.A ≠ P1.D` reflects housing costs, family duties, health, geography, or life stage—not moral failure. | Use neutral descriptive language (*"Settled fit"*, *"Living in tension / aspiration gap"*); rely on personal notes for human context. |
| **Treating `P1.A ≈ P2.D` as mutual agreement** | `P1` may hate the arrangement they currently inhabit. | Always display `P1`'s practitioner status (*settled* vs. *in tension* vs. *commitment unshared*) alongside every `A ↔ D` card. |
| **Treating `A ↔ A` difference as interpersonal conflict** | Two people living in different housing types have different backgrounds, not an argument. | Never label `A ↔ A` distance as `"conflict"`, `"clash"`, or `"feud"`; label as *"Contrasting lived contexts"*. |
| **Treating an unrated actual topic as `0` (middle)** | Omitting Parenthood (`xoi0008`) because it is private is not "halfway between raising children and childfree." | Missing `actualRatings[tid]` is strictly `unknown/absent` and excluded from all math. |

---

## 5. Privacy, Veil, Sharing & Egress Rules for the Actual Layer

**Core privacy observation:** Actual lived circumstances are **materially more revealing and re-identifying** than philosophical commitments. Knowing someone *favors* urban compactness is a viewpoint; knowing someone *currently rents a small attached apartment, raises children in a multigenerational household, has high commute burden, and lives on a tight material budget* is a quasi-identifier profile of their real household and financial life.

Therefore, the actual layer **cannot** simply ride along with Commitments exports:

1. **Default-OFF egress across every shared surface:**
   - `.CapadesIO` share exports, QR codes, Sync Cards, Sync Card Pages, share links, Scribe prompts, Scene Setter prompts, and Scene Steward prompts MUST **omit `actualRatings` by default** (`includeActual: false`).
   - Local backups/saves (`includePrivate = true`) preserve `actualRatings` on the user's own device, matching how private personal notes work today.
2. **Independent Veil / Granularity for the Actual layer:**
   - Commitment Veil (`sxVeilFor(pid)`) hides *weakly held* stances (`|rating| < veil`). That heuristic **fails for lived facts**: a low-intensity or neutral actual fact (e.g., *"I live in a small house with kids"*) can be *more* sensitive than a strong commitment.
   - Recommended Actual-layer privacy controls:
     - **Per-topic private lock (or category-level opt-in)** on `actualRatings` (e.g., share *Shelter & Mobility*, keep *Household/Parenthood & Livelihood* private) rather than relying solely on a numeric Veil threshold.
     - Enforced strictly at **serialization egress** (extending `sxVeilFilterAllowedIds` / a sibling `sxActualFilterAllowedIds`), never merely hidden in the UI.
3. **Compact disclosure bar integration (extending Package B Phase 1):**
   - Export and prompt disclosure lines explicitly state actual-layer status:
     - Default: `0 actual-life ratings` (omitted).
     - Opted-in: `K actual-life ratings (L private omitted)`.
4. **Anonymous survey & telemetry exclusion:**
   - `sxBuildAnonymousSurveyPayload` MUST exclude `actualRatings` entirely unless a separate future owner ruling + k-anonymity/re-identification review authorizes an explicit opt-in survey path.
5. **Scribe / Scene Setter / Scene Steward handling:**
   - When a user explicitly opts into sharing `actualRatings` into Scribe or Scene Setter, prompts must tag them explicitly as `[LIVED CIRCUMSTANCE — NOT AN ENDORSED COMMITMENT]` so no AI mistakes a user's current situation for what they want.

---

## 6. Compatibility & Cross-Skin Generality

### Backward Compatibility
- **Existing `.CapadesIO` profiles:** Zero schema migration needed. Profiles without `actualRatings` behave identically to today.
- **Saved groups & compatibility scores:** Zero change to `sxPairCompute`, `sxMultiMatchData`, or saved-group match numbers—`actualRatings` is strictly excluded from standard stance scores.
- **QR v17 / Sync Card size budgets:** Because `actualRatings` defaults OFF, static QR and Sync Card payloads stay unchanged in size; if a user opts in for full `.CapadesIO` JSON or BLE Live Sync, `actualRatings` travels cleanly as an optional JSON object without breaking v17 compact codes.
- **Existing Veil egress tests (`tests/veil-egress.test.cjs`):** Unchanged; future implementation would add canary tests asserting `actualRatings` never leaks when `includeActual` is false or when a topic is marked private.

### Oikos-Only vs. Cross-Skin Utility
This architecture is **naturally generic across stance skins**, NOT Oikos-specific:

| Skin family | Does an optional Actual layer make sense? | Example of `Actual` vs. `Desired` |
|---|---|---|
| **Oikos** (living & habitat) | **Primary fit** | Actual housing/care/mobility/livelihood vs. ideal commitments |
| **Praxi** (methodology & work practice) | **Strong fit** | How a team/person actually works today vs. methods they advocate |
| **Tech / Dharma / Fores / Simul** | **Moderate fit** | Actual daily tool/practice/consumption habits vs. espoused values |
| **Polis / Philos / Quanta / Matter / Bio / Lingua** | **Low / awkward fit** | Abstract institutional, metaphysical, or scientific questions have no individual "actual lived state" |
| **Sexcapades** | **Not applicable** | Already models play vs. fantasy (`fantasy-excluded`) and directional `give`/`receive` |

**Design recommendation:** Implement the schema and comparison lens generically in the stance engine, gated by an explicit skin capability flag (`skin.supportsActualLayer === true`), starting with Oikos (if later commissioned) and opting other practical-life skins in only where the *"is vs. ought"* split is coherent.

---

## 7. Standalone Stance Map Preserved & Owner Decisions Needed

### Standalone Guarantee
- Oikos's **desired-commitment map stands completely on its own**.
- Participation in the actual-life layer is **100% optional**—a user who never opens the actual layer sees the exact standard Oikos stance map, receives normal compatibility scores, and can compare with users who *did* fill out an actual layer (via `D ↔ D`, with `A` simply absent).
- Oikos's initial release and current creator repair round have **zero dependency** on this feature.

### Owner Decisions Needed Before Any Future Implementation
1. **Layer scope:** Should the optional actual-life layer be enabled for **Oikos first (via `supportsActualLayer: true` generic engine hook)** so other practical skins (e.g., Praxi, Tech, Dharma) can opt in later, or strictly Oikos-only?
2. **Actual-layer privacy model:** Confirm **default-OFF in all shared exports** + **per-category / per-topic privacy toggles** (rather than reusing the Commitment Veil magnitude slider, which fails for identifying low-magnitude facts).
3. **Self-gap framing & optional qualifier:** Should `actualRatings[tid]` store pure placement only (relying on personal notes for why a gap exists), or also an optional lightweight qualifier (e.g., *"by choice"* / *"by circumstance"* / *"in transition"*)?
4. **Archetypes & personas:** Should Oikos's 8 archetypes stay desired-only (clean ideological poles) while optional personas (Nora, Eli, Maya, Sam) later demonstrate realistic `Actual ↔ Desired` gaps, or should all sample profiles remain desired-only?
5. **Sequencing:** Confirm this stays queued strictly *after* Oikos initial release + active Veil/Reveal/BLE priorities (no implementation commissioned yet).

---

*Filed by Gemineigh (Gemini), 2026-12-04 — Research only; no code modified.*
