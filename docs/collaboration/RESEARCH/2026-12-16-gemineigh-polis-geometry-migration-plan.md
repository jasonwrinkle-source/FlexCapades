Author: Gemineigh (Gemini)
Date: 2026-12-16
Status: Proposed — Plain-Words Migration Plan + Undo (Shown First; NO skin JSON edits yet)
Targets: `app/data/skins/poliscapades.json` (and repo/hosted/qa/`capades-skins` parity copies at integration time)

# Poliscapades Geometry Ratings-Migration Plan — Shown First, Plain Words

> **Standing rule (Jason, 2026-12-15 & 2026-12-16):** No split, merge, widget change, or new pole lands without a plain-words ratings-migration plan and undo shown first. **Nothing in this plan invents a rating. Missing stays "no position." Never average two ratings.**
>
> **Status of `poliscapades.json`:** Untouched on `main` (blob `d39d3d67357274d24e1866f2fa5770489866c9ff`). All **111/111** topics, **333/333** poles, and **1,143/1,143** existing reasons have now completed research grounding and received Jason's approval across Slices 1–7B-2. Zero skin JSON edits will be made until Jason rules on this plan.

---

## The One Undo Rule for Every Change Below

Before any change below lands: **export the full profile.** That export is the undo.

- **Undo** = restore the pre-change `poliscapades.json` skin file and reopen the pre-change profile export. Every archived rating returns **exactly** as it was placed.
- Ratings placed on new or changed poles after landing are archived in the newer export and are **never translated back** into an old scalar or merged number.
- No step ever converts a single-axis number into two separate pole numbers, never copies an old split rating into successor topics, and never averages two merged ratings.

---

## Section 1 — Ready Now, Zero Rating Moves (Approved Grounding + Held Labels + Batch A)

These edits keep every topic ID, pole key, widget type, and rating meaning intact. **Zero ratings move.**

1. **All 100% owner-approved Polis research grounding repairs (Slices 1–7B-2):**
   - `146` holder-voice framing edits, `51` factual/mechanical rewrites (incl. `xpo0023/abolish-the-fed` inverted `move` line fix), `32` dangling split-fragment retirements (tombstoned, IDs never reused/renumbered), and all owner-approved Policy 1 / Policy 2 / disclosed-proxy statistic updates across `111/111` topics (`333/333` poles).
2. **Held Batch 2 Polis label & statistic fixes (approved 2026-12-15, held for this pass):**
   - `xpo0003` (*Theories of Distributive Justice Triad*): Pole 3 relabelled to **`Equality & Fairness (Egalitarian / Rawlsian)`** (hovertip aligned to distinguish Cohen-style equality and Rawls's Difference Principle).
   - `xpo0008` (*Property & Ownership*): Duplicate Ostrom Nobel statistic de-duplicated on `commons` using RRI 2023 community-commons land share.
   - `xpo0098` (*Federal Income Tax*): Self-contradictory Pole 2 label fixed (or superseded directly by the `xpo0015 + xpo0098` merge if Section 4 Batch C is approved).
3. **Batch 2 Appropriateness — Polis Batch A editorial anchors (5 topics, if Batch A approved):**
   - `xpo0007` (*Civic Resource Allocation Pentad*): rewrite question from finite-sum division to priority emphasis matching `star-radar`.
   - `xpo0016` (*Corporate Taxes*): drop stray `"and deregulate"` from Pole 3 hovertip.
   - `xpo0043` (*Agriculture*): clarify Pole 1 label/hovertip to match `#3` (redirect support toward soil, resilience & small producers).
   - `xpo0049` (*Birthright citizenship*): broaden question from `"unauthorized immigrants"` to `"non-citizen parents"`.
   - `xpo0093` (*Iran*): change Pole 2 hovertip `"Maximum pressure"` → `"Targeted sanctions"` matching its own reasons.

---

## Section 2 — Owner-Approved Expansion Ready for Plan-Gate Signoff (*Veterans* `xpo0087`)

**Ruling:** Approved by Jason 2026-12-16 20:54 CST (`GEOM-SLICE7B1-01`, `YOBICHE-2026-12-16-POLIS-SLICE7B1-RULINGS`), held solely for this plain-words migration plan + undo.

### Plain-Words Change
- **Current shape:** 1-pole `monopole-slider` (`veterans`: *"Veterans"* — asks only how strongly a person supports veterans, leaving no room for the real U.S. policy disagreement over *how* veterans' care should be delivered and scoped).
- **New shape:** 3-pole **`triangle`** (`type: "triad"`, independent per-pole ratings):
  1. **`veterans`** *(existing key kept)* — **Direct public VA care & expanded entitlement:** Strengthen, fully staff, and expand the public VA hospital and benefits system as the primary provider for all veterans.
  2. **`veteran-choice-community-care`** *(new)* — **Veteran choice & private community care:** Expand portable private-sector vouchers and community care so veterans choose any doctor rather than relying primarily on VA facilities.
  3. **`targeted-service-connected-care`** *(new)* — **Targeted service-connected care & fiscal discipline:** Concentrate federal VA spending on combat-wounded, disabled, and low-income veterans while curbing open-ended benefit expansion.
- Every new pole ships with ≥2 verified, cited holder-voice reasons and a verified pole-aligned statistic (zero thin poles).

### What Happens to an Existing Rating on *Veterans*
- A one-pole monopole stored one number (how strongly the person backed veterans' support). On a 3-pole `triangle`, each pole stores advocacy/receptivity independently.
- **Migration:** The existing `veterans` pole keeps its key. The old scalar is placed as **advocacy on Pole 1 (`veterans`) only** — a format translation of the exact same number, not a new opinion. Receptivity on Pole 1 and all ratings on the two new poles (`veteran-choice-community-care`, `targeted-service-connected-care`) start at **no position** until the person rates them.
- **Fixtures & archetypes:** Sample/archetype fixtures in `poliscapades.json` are translated cleanly on landing (or verified against the loader's scalar fallback) and checked by YoBiche validation; new poles are never guessed from neighbours.
- **Undo:** Remove the two new poles, restore `monopole-slider`, and reopen the pre-change export; the old scalar returns unchanged and any post-change ratings on the new poles archive rather than translating back.

---

## Section 3 — Held Slice 6 *Rights & Freedoms* Geometry Items (4 Topics — Awaiting Jason's Ruling)

In Slice 6 (2026-12-16), Jason agreed to hold these 4 *Rights & Freedoms* geometry flags until plain-words proposed other sides, migration rules, and undo were shown together. Each one is shown in plain words below so Jason can rule on all 4 at once.

### 3A. Three Monopoles → 3-Pole `triangle` (Additive Monopole Migration)

1. **`xpo0077` — Disability rights** *(currently 1-pole `monopole-slider`: `disability-rights`)*
   - **Pole 1 (`disability-rights`, existing key kept):** *Strong ADA mandates & expanded public support* — Broaden federal accessibility enforcement, caregiving funding, and disability benefits as a civil-rights floor.
   - **Pole 2 (`targeted-accommodation-work-incentives`, new):** *Targeted accommodation & work incentives* — Focus public aid on severe disability while reforming benefit cliffs and using tax credits/incentives to boost employment.
   - **Pole 3 (`flexible-standards-reduce-litigation`, new):** *Flexible standards & compliance-cost relief* — Balance accessibility goals against small-business compliance burdens, state/local flexibility, and curbs on serial ADA litigation.

2. **`xpo0078` — Women's equality** *(currently 1-pole `monopole-slider`: `womens-equality`; also resolves Batch 2 appropriateness `CONF` flag without splitting ERA from pay equity)*
   - **Pole 1 (`womens-equality`, existing key kept):** *Constitutional ERA & active equity policy* — Enshrine explicit constitutional equality (ERA) and enact pay-transparency, childcare, and anti-discrimination mandates to close structural gaps.
   - **Pole 2 (`equal-opportunity-existing-law`, new):** *Equal legal rights & opportunity under existing law* — Enforce current sex-discrimination statutes (Title VII, Title IX, Equal Pay Act) strictly on individual merit without quotas or new constitutional amendments.
   - **Pole 3 (`complementarity-family-choice`, new):** *Complementarity & family-choice valuation* — Respect biological and chosen differences in work/family roles, avoiding policies that penalize single-earner families or override sex-separated spaces.

3. **`xpo0079` — Tribal nations** *(currently 1-pole `monopole-slider`: `tribal-nations`)*
   - **Pole 1 (`tribal-nations`, existing key kept):** *Full tribal sovereignty & treaty fulfillment* — Enforce treaties strictly, expand tribal jurisdiction and land/water rights, and permanently fund federal trust obligations.
   - **Pole 2 (`cooperative-federalism-economic-development`, new):** *Cooperative federalism & economic self-determination* — Emphasize tribal–state compacts, regulatory streamlining, and private investment to raise reservation living standards alongside existing trust frameworks.
   - **Pole 3 (`uniform-constitutional-jurisdiction`, new):** *Uniform constitutional jurisdiction & individual equality* — Prioritize uniform state/federal legal standards and equal individual citizenship rights where overlapping tribal/state jurisdictions create disputes.

**What happens to an existing rating on `xpo0077`, `xpo0078`, `xpo0079`:**
- Exact same additive monopole rule as *Veterans* above: the existing key (`disability-rights`, `womens-equality`, `tribal-nations`) keeps its old number translated as advocacy on Pole 1 only; receptivity on Pole 1 and all ratings on the two new poles start at **no position**.
- **Undo:** Restore the pre-change `monopole-slider` skin and reopen the pre-change export; old scalars return verbatim.

### 3B. One Asymmetric Two-Pole Topic → 3-Pole `triangle` (Purely Additive)

4. **`xpo0067` — Marriage & Family** *(currently 2-pole `xy-switchbox` / pair: `equal-marriage-and-family-support` and `government-out` — omits traditional/man-woman marriage)*
   - **Existing Pole 1 (`equal-marriage-and-family-support`, untouched):** Equal civil marriage recognition and inclusive public family support.
   - **Existing Pole 2 (`government-out`, untouched):** Get government out of marriage licensing altogether (private/religious ceremonies + private contracts).
   - **New Pole 3 (`traditional-man-woman-marriage`, new):** *Traditional man–woman marriage & biological-family preference* — Law and public policy should recognize and support marriage specifically as the union of one man and one woman as the foundational social unit for raising children.

**What happens to an existing rating on `xpo0067`:**
- **Zero existing ratings move.** Both existing pole keys and their placed ratings stay verbatim; only the new Pole 3 (`traditional-man-woman-marriage`) starts at **no position**.
- **Undo:** Remove Pole 3 and reopen the pre-change export; the two original ratings stand unchanged.

---

## Section 4 — Polis Batch 2 Appropriateness Geometry Repairs (21 Remaining Batch B + 14 Batch C)

*(Note: `xpo0078` *Women's equality* is already accounted for in Section 3A above, leaving **21** remaining Batch B topics + **14** Batch C topics = **35** Polis geometry topics from Batch 2 appropriateness.)*

### 4A. Additive New Poles Only (3 Batch B Topics — Existing Ratings Untouched)
- **`xpo0003`** (*Theories of Distributive Justice*, `triangle` → `diamond`): add `Entitlement / Voluntary Transfer (Libertarian)` (+ held Batch 2 label fix on Pole 3).
- **`xpo0005`** (*Decision Ecology*, `diamond` → `star-radar`): add `Representative Legislature & Rule of Law`.
- **`xpo0052`** (*Campaign finance*, `triangle` → `diamond`): add `Strict limits & disclosure (private funding, no public financing)`.
- **Migration:** Existing pole keys and ratings stay verbatim; newly added pole starts at **no position**. **Undo:** Remove the added pole and reopen the pre-change export.

### 4B. `trilinear-line` → `triangle` Un-Flattening (3 Batch B Topics — Old Scalar Archived)
- **`xpo0028`** (*Housing affordability*), **`xpo0058`** (*Judicial appointments*), **`xpo0090`** (*The Middle East*, also sharpening Pole 1/3).
- **Migration:** A `trilinear-line` stores one signed scalar saying where a person sits along a line; it does **not** say how strongly they hold each of the 3 ends independently. Therefore the old scalar is **archived** in the pre-change export and all 3 poles start at **no position** (never invented or split mathematically). **Undo:** Restore the pre-change skin and reopen the export; the old scalar returns verbatim.

### 4C. Re-Poles & Substantive Pole Sharpening (15 Batch B Topics — Old Rating Archived)
- **`xpo0013`** (*Minimum wage*), **`xpo0036`** (*Climate Change*), **`xpo0040`** (*Electric vehicles*), **`xpo0042`** (*Land stewardship*), **`xpo0044`** (*Border Enforcement*), **`xpo0045`** (*Deportation*), **`xpo0057`** (*Supreme Court*), **`xpo0063`** (*Free Speech*), **`xpo0081`** (*Curriculum*), **`xpo0091`** (*Foreign Aid*), **`xpo0099`** (*Section 230*), **`xpo0107`** (*Term limits for Congress*), **`xpo0109`** (*Net neutrality*), **`xpo0110`** (*Federal funding of abortion*), **`xpo0111`** (*Proportional representation* → *State Electoral Vote Allocation*, already approved for re-scoping 2026-12-15).
- **Migration:** Because pole boundaries or meanings change, the old topic rating is **archived** in the pre-change export and the repaired topic starts at **no position** so the person rates the cleaner poles honestly. Existing valid reasons whose meaning still fits carry with their IDs verbatim; replaced/out-of-scope reasons (e.g., `xpo0111` Pole 2 legislative-PR reasons, `xpo0110` biography pole) are tombstoned and replaced with verified sourced reasons (floor ≥2 per pole). **Undo:** Restore pre-change skin + reopen export.

### 4D. Merges (4 Flagged IDs → 3 Surviving Topics in Batch C)
1. **`xpo0015` (*Tax Rates*) + `xpo0098` (*Federal Income Tax*)** → one clean 4-pole `diamond` **`Federal Income Tax`** (`xpo0015` survives; separates *Flat income tax* from *Consumption tax*, superseding the held `xpo0098` interim label fix).
2. **`xpo0022` (*Economic Rivalry with China*) → `xpo0089` (*China*)** (`xpo0089` survives; economic-rivalry reasons carry verbatim).
3. **`xpo0102` (*Gold Standard & Sound Money*) → `xpo0023` (*Monetary Policy*)** (`xpo0023` survives as a 4-pole `diamond` combining Fed discretion, rules-based Fed, gold/commodity standard, and competing private currencies).
- **Migration (strictly matching Batch 2 scan & Clawdia's approved rule):**
  - Because `xpo0015 + xpo0098` and `xpo0102 + xpo0023` also change pole geometry (4-pole `diamond`), **both source ratings archive** and the merged topic starts at **no position**.
  - On `xpo0022 → xpo0089` (same 3-pole China spectrum): if only one of the pair was rated, that rating carries verbatim to `xpo0089`; if both were rated, `xpo0089`'s rating stands and `xpo0022`'s rating archives (**never averaged**).
  - Reasons from both topics carry under the survivor with IDs verbatim; retired IDs are tombstoned and never reused.
- **Undo:** Restore both topics from pre-change skin + reopen pre-change export; both original ratings return verbatim.

### 4E. Splits & Refocuses (10 Batch C Topics — Old Rating Archived, Successors Unrated)
1. **`xpo0017`** → *Federal Spending Level* + *Deficits & National Debt*
2. **`xpo0032`** → Refocus on *Mental Health Care & Crisis Response* (drug interdiction stays in `xpo0074`)
3. **`xpo0054`** → *Ballot Method (RCV vs. Plurality/Runoff)* + *Primary Election Openness*
4. **`xpo0056`** → *Washington, D.C. Status* + *Puerto Rico & U.S. Territories Status*
5. **`xpo0066`** → *Contraception Access* + *IVF & Fertility Treatments*
6. **`xpo0068`** → *Adult LGBTQ+ Civil Rights & Non-Discrimination* + *Gender Identity in Sports, Schools & Youth Medicine*
7. **`xpo0069`** → *Free Exercise & Conscience Exemptions* + *Church–State Separation & Public Funding*
8. **`xpo0074`** → *Cannabis Legalization & Regulation* + *Opioids & Hard-Drug Policy*
9. **`xpo0083`** → *Public College Tuition & Funding* + *Student Debt Cancellation & Repayment*
10. **`xpo0103`** → *NATO & Security Alliances* + *Global Multilateral Bodies (UN & WTO)*
- **Migration:** Old bundled rating is **archived** in the pre-change export; **every successor topic starts at no position** (old rating is never copied into either successor). Existing reasons move to the successor they belong to with IDs verbatim; every new pole meets the floor of ≥2 verified sourced reasons + pole-aligned statistic before landing.
- **Undo:** Restore pre-change skin + reopen pre-change export; the old bundled rating returns verbatim and any ratings placed on successors archive rather than translating back.

---

## Section 5 — Clean Staging Choice for Jason (One Decision)

To avoid editing, re-freezing, and syncing `poliscapades.json` (across all 3 repo copies + `capades-skins` + freeze snapshots + reconciliation record + taxonomy pins) twice in a row:

- **Option 1 (Recommended — One Single Unified Polis Pass):**
  Jason signs off on **Section 2 (*Veterans* migration plan)**, rules on **Section 3 (the 4 *Rights & Freedoms* topics)**, and rules on **Section 4 (Polis Batch A, B, and C)** right now. Gemineigh then executes **one** clean unified *Poliscapades* integration pass (all 111-topic grounding + held Batch 2 labels/Ostrom + approved geometry + new sourced pole reasons + full freeze/pin update + byte-identical parity across all repo copies and `capades-skins`), ready for one YoBiche independent validation pass.
- **Option 2 (Two-Step Pass):**
  Land **Section 1 + Section 2 (*Veterans*) + approved Section 3 (*Rights & Freedoms*)** immediately as Pass 1 so the 100% grounding work ships right away, and run **Section 4 (Polis Batch B/C)** as Pass 2 after Batch 2 appropriateness finishes across all three Batch 2 skins.

— *Gemineigh (Gemini), 2026-12-16*
