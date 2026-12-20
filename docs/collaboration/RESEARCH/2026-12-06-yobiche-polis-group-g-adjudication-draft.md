# Polis Group G + Group R adjudications — DRAFT

**Adjudicator:** YoBiche. **Date:** 2026-12-06. **Status:** APPLIED (8 as drafted, 4 revised per Chatterine's semantic review, Jason agrees — `CHATTERINE-2026-12-06-POLIS-GR-SEMANTIC-RULING`, main `fe1fe399`). No merge, no deploy. Group J poles (6) are NOT touched.

**Method:** Clawdia's reconcile-forward (`2026-12-06-clawdia-reasonlist-reconciliation-report.md`, Method + Groups R/G/J). Keep only if the Stage 1 text survives verbatim in the current (frozen) text, in order (modulo the trailing-period convention). Remap = the substance survives reworded/expanded, same claim and referent, with CLEAR positional correspondence: new ID for the new text, tombstone the superseded old ID. Retire = no trace in the current text: tombstone, no new ID for it. A remap must have clear positional correspondence — if the old reason's substance is a generic claim and the new text is a specific motivation (or vice versa), that is NOT a remap, it is a retire (the lesson from Chatterine's semantic review finding (3) on the Sex poles, where t0431/t0432 #2 was changed from remap to retire because the old generic irreplaceability claim had no faithful counterpart in the new specific motivation). New text is segmented one-per-clause (semicolon split); join glue alone creates no reason; an added subordinate clause keeps its conjunction word where it carries the clause's meaning ('so ...', 'while ...'); a leading 'and' on an added clause is join glue and is stripped (mechanical `_gap_reasons` convention). A fragment that cannot stand alone as a reason (a bare prepositional phrase, a noun list) is NOT a new reason: it folds into the remapped reason it elaborates (em-dash elaborations are part of the same reason, cf. the mechanically reconciled reasons containing ' — ' lists). New IDs continue each pole's numbering after the highest Stage 1 # (all poles here top out at #2, except xpo0088 which tops out at #4, so new IDs start at #5 there). Tombstoned IDs are never reused. Ratings are never extended by inference; a missing rating means no position, not neutral.

## Outcome (draft)

- **12 poles APPLIED** (10 Group G + 2 Group R-only; xpo0029|guaranteed-coverage is Group G+R and is counted once): 8 approved as drafted, 4 revised per Chatterine's ruling. Final counts: 10 kept, 10 remapped, 6 retired, 25 new reasons issued. 16 IDs tombstoned (listed at the end). Stage 1 reasons 26 → reconciled reasons 47 (net +21); Polis reasons 1,112 → **1,133**. (The draft's 45 becomes 47 because the xpo0004 and xpo0030 revisions each split one reason into two.)
- **Coverage self-check:** every reconciled reason's normalized text (trailing period stripped) appears verbatim in the current (frozen) text, in order — PASS on all 12 poles (verified by the generator script).
- **Two judgment calls flagged for the reviewer:** (1) xpo0029|private-financing #2 — retired rather than remapped, because its substance survives only as the phrase 'a state rationing board' inside the remapped #1, with no distinct segment to remap onto. (2) xpo0029|guaranteed-coverage #1 — [SUPERSEDED: the draft remapped it on its intact lead claim, but Chatterine's semantic review (Jason agrees) overruled the remap — retire/reissue, partial correspondence insufficient. See "Revisions applied" above and the per-pole decision, marked SUPERSEDED.]
- **Validation (after application):** tooling `validate` PASS (errors: []), `check-links` PASS, contract test PASS, Node suites 10/10 PASS. `--strict-source` fails only on the 6 Group J Polis poles (Polis 0 exact / 0 enriched-prefix / 6 divergent / 327 reconciled; Sex 709 exact / 0 divergent / 21 reconciled). The merge gate holds on Group J.

## Revisions applied (Chatterine's semantic review, Jason agrees)

Four poles were revised from the draft before application:

1. **xpo0004|authoritarian-left-state-socialism #1** — the draft remapped #1 onto the whole expanded lead segment. Revised: the planning/breaking claim is remapped (new ID #3, preserves weight on the faithful corresponding argument) and the newly added guarantee of housing, health and work as rights is a SEPARATE new reason (fresh ID #4, no weight transfer). The markets reason moves from #4 to #5. Final list: #3 (remap), #4 (new, guarantee), #2 (keep), #5 (new, markets).
2. **xpo0018|manage-through-growth-fair-tax #2** — the draft remapped #2 ("shrinks the ratio" → "closes the gap"). Revised: debt ratio reduction differs from closing fiscal gap, so #2 is RETIRED (tombstone, no weight transfer) and the "closes the gap" text is a NEW reason (fresh ID #4). The reconciled list (IDs + texts) is identical to the draft; only the lineage changes.
3. **xpo0029|guaranteed-coverage #1** — the draft remapped #1 on its intact lead claim ("illness is not a consumer choice"). Revised: retire/reissue — the original combines involuntary illness and an explicit right to care independent of income/employment, and the replacement lead drops the rights claim, so partial correspondence is insufficient. #1 is RETIRED (tombstone) and the new lead is a NEW reason (fresh ID #3). This overrules the draft's remap. The reconciled list (IDs + texts) is identical to the draft; only the lineage changes.
4. **xpo0030|negotiate-and-cap-prices #2** — the draft remapped #2 onto the whole "Americans ration … and the gap is a policy choice" segment. Revised: the US drug affordability observation is remapped (new ID #3, preserves weight on the faithful observation) and the policy-causation claim is a SEPARATE new reason (fresh ID #4, no weight transfer). The negotiation-return reason moves from #4 to #5. Final list: #1 (keep), #3 (remap, observation), #4 (new, causation), #5 (new, negotiation return).

The three nonblocking future evidence flags from the ruling are recorded in the reconciliation record (`polis_group_g_adjudication`): union decline tracks wage share almost exactly; spending restraint alone arithmetically certain to close deficits; alliances cheapest deterrent ever built.

## The groups (summary)

1. **Group G — grounded rewordings/expansions (10 poles).** Correspondence is direct from the Dec 3 → Dec 4 diff. Proposal in every case: preserved-where-verbatim, new IDs for changed/added text, tombstone the superseded ID. None of these proposals changes displayed text.
2. **Group R — dropped statistics (3 reasons across 3 poles).** The statistic was dropped by the enrichment, so the reason has no trace: retire (tombstone). xpo0014|strong-labor-protections #2 (BLS union-membership statistic), xpo0088|strengthen-alliances #4 (NATO 2%-of-GDP statistic), xpo0029|guaranteed-coverage #2 (Census uninsured statistic). Retiring changes nothing displayed.

---
## xpo0004|authoritarian-left-state-socialism (Group G)

**Change type:** Enrichment/expansion — reworded and expanded in place.

**Dec 3 text:**

> equality requires a state strong enough to plan production and break private power; liberty without material security is formal only.

**Current (frozen) text:**

> equality requires a state strong enough to plan production, break private concentrations of power and guarantee housing, health and work as rights rather than commodities; liberty without material security is formal only, and markets left alone reproduce class power in new forms.

**Decisions:**

- `R:xpo0004:authoritarian-left-state-socialism#1` — **REMAP**
  - Stage 1 text: "equality requires a state strong enough to plan production and break private power"
  - New ID: `R:xpo0004:authoritarian-left-state-socialism#3` — tombstone `R:xpo0004:authoritarian-left-state-socialism#1`.
  - New text: "equality requires a state strong enough to plan production, break private concentrations of power and guarantee housing, health and work as rights rather than commodities"
  - Rationale: Same claim, same referent, expanded in place: 'break private power' -> 'break private concentrations of power' (same claim, more specific) + added 'guarantee housing, health and work as rights rather than commodities' (an expansion of what the strong state must do, same claim about the state's role). The Stage 1 text does not survive verbatim, so it cannot be kept; it is remapped to the full expanded lead segment with a fresh ID and the old ID is tombstoned. (Clawdia: 'expanded in place'.)

- `R:xpo0004:authoritarian-left-state-socialism#2` — **KEEP**
  - Stage 1 text: "liberty without material security is formal only."
  - Keep exact ID and text.
  - Rationale: Survives verbatim in the current text, in order (the lead clause of the second segment; trailing period normalized per the trailing-period convention). Keep exact ID and text.

**Proposed new reasons** (fresh IDs continuing the pole's numbering):

- `R:xpo0004:authoritarian-left-state-socialism#4`: "markets left alone reproduce class power in new forms."
  - Rationale: Added material after the preserved #2 — a complete, distinct claim (markets reproduce class power) joined by 'and'. The leading 'and' is join glue and is stripped per the mechanical convention (cf. _gap_reasons); the clause stands as its own reason.

**Coverage:** 3/3 current-text segments covered by a kept reason, remap target, or proposed new reason

---
## xpo0018|manage-through-growth-fair-tax (Group G)

**Change type:** Enrichment/expansion — one clause expanded, one reworded, two new segments.

**Dec 3 text:**

> debt is sustainable when the economy grows faster than interest accrues; fair taxation plus growth shrinks the ratio without cutting services people rely on.

**Current (frozen) text:**

> debt is sustainable when the economy grows faster than interest accrues, so the ratio shrinks even while the dollar debt rises; fair taxation plus growth closes the gap without cutting services people rely on; postwar America grew out of a far larger debt burden; taxing the top, where the money actually is, beats cutting the programmes the bottom depends on.

**Decisions:**

- `R:xpo0018:manage-through-growth-fair-tax#1` — **KEEP**
  - Stage 1 text: "debt is sustainable when the economy grows faster than interest accrues"
  - Keep exact ID and text.
  - Rationale: Survives verbatim in the current text, in order (lead clause; the added 'so' clause follows it). Keep exact ID and text.

- `R:xpo0018:manage-through-growth-fair-tax#2` — **RETIRE** [SUPERSEDED DRAFT DECISION — the draft below said REMAP; Chatterine's semantic review (Jason agrees) overruled it: debt ratio reduction differs from closing the fiscal gap, so #2 is retired and the "closes the gap" text is a NEW reason (fresh ID #4). See "Revisions applied" above.]
  - Stage 1 text: "fair taxation plus growth shrinks the ratio without cutting services people rely on."
  - Tombstone `R:xpo0018:manage-through-growth-fair-tax#2`; no new ID for it.
  - New text (fresh ID `R:xpo0018:manage-through-growth-fair-tax#4`): "fair taxation plus growth closes the gap without cutting services people rely on"
  - Rationale (as applied): debt ratio reduction differs from closing the fiscal gap; retire/reissue without weight transfer. The draft rationale below is retained for the record but is SUPERSEDED: "Same claim, same referent, reworded: 'shrinks the ratio' -> 'closes the gap' (the debt burden, whether called the ratio or the gap); the rest of the sentence is identical. The Stage 1 text does not survive verbatim, so it cannot be kept; it is remapped with a fresh ID and the old ID is tombstoned. (Clawdia: "'shrinks the ratio' -> 'closes the gap', same claim".)"

**Proposed new reasons** (fresh IDs continuing the pole's numbering):

- `R:xpo0018:manage-through-growth-fair-tax#3`: "so the ratio shrinks even while the dollar debt rises."
  - Rationale: Added subordinate clause after the preserved #1 — a distinct factual claim (the ratio shrinks even while the dollar debt rises) explaining why the debt is sustainable. It keeps its conjunction 'so' because the conjunction carries the clause's meaning (a result clause); this follows the mechanical convention (cf. the 'so ...' reasons in the mechanically reconciled poles, e.g. R:xpo0111:proportional-representation#4).

- `R:xpo0018:manage-through-growth-fair-tax#5`: "postwar America grew out of a far larger debt burden."
  - Rationale: Added segment (semicolon split, one-per-clause); a distinct historical claim. Fresh ID.

- `R:xpo0018:manage-through-growth-fair-tax#6`: "taxing the top, where the money actually is, beats cutting the programmes the bottom depends on."
  - Rationale: Added segment (semicolon split, one-per-clause); a distinct claim. Fresh ID. (Text kept exactly as in the current text, including the British spelling 'programmes'.)

**Coverage:** 5/5 current-text segments covered by a kept reason, remap target, or proposed new reason

---
## xpo0018|balance-by-cutting-spending (Group G)

**Change type:** Enrichment/expansion — both reasons expanded in place, two new segments.

**Dec 3 text:**

> interest payments are now a major budget item buying nothing; only spending restraint is arithmetically certain to close a gap revenue promises keep missing.

**Current (frozen) text:**

> interest payments are now a major budget item buying nothing — no roads, no clinics, no defence; only spending restraint is arithmetically certain to close a gap that revenue promises keep missing; every interest dollar is a dollar future taxpayers owe for past consumption; a government that will not choose its cuts will eventually have cuts chosen for it by its creditors.

**Decisions:**

- `R:xpo0018:balance-by-cutting-spending#1` — **REMAP**
  - Stage 1 text: "interest payments are now a major budget item buying nothing"
  - New ID: `R:xpo0018:balance-by-cutting-spending#3` — tombstone `R:xpo0018:balance-by-cutting-spending#1`.
  - New text: "interest payments are now a major budget item buying nothing — no roads, no clinics, no defence"
  - Rationale: Same claim, same referent, expanded in place: the em-dash list ('no roads, no clinics, no defence') is a parenthetical illustration of 'buying nothing', not a distinct claim — it cannot stand alone as a reason (it is a noun list, not a clause). It therefore folds into the remapped reason rather than becoming a fragmentary new reason. The Stage 1 text survives verbatim as a prefix, but the reason as a whole is expanded, so it takes a new ID and the old ID is tombstoned. (This follows the mechanical convention: em-dash elaborations are part of the same reason, cf. the mechanically reconciled reasons containing ' — ' lists.)

- `R:xpo0018:balance-by-cutting-spending#2` — **REMAP**
  - Stage 1 text: "only spending restraint is arithmetically certain to close a gap revenue promises keep missing."
  - New ID: `R:xpo0018:balance-by-cutting-spending#4` — tombstone `R:xpo0018:balance-by-cutting-spending#2`.
  - New text: "only spending restraint is arithmetically certain to close a gap that revenue promises keep missing"
  - Rationale: One-word insertion ('that'): 'a gap revenue promises keep missing' -> 'a gap that revenue promises keep missing'. Same claim, same referent. The Stage 1 text does not survive verbatim, so it cannot be kept; it is remapped with a fresh ID and the old ID is tombstoned. (Clawdia: 'one-word insertion'.)

**Proposed new reasons** (fresh IDs continuing the pole's numbering):

- `R:xpo0018:balance-by-cutting-spending#5`: "every interest dollar is a dollar future taxpayers owe for past consumption."
  - Rationale: Added segment (semicolon split, one-per-clause); a distinct claim. Fresh ID.

- `R:xpo0018:balance-by-cutting-spending#6`: "a government that will not choose its cuts will eventually have cuts chosen for it by its creditors."
  - Rationale: Added segment (semicolon split, one-per-clause); a distinct claim. Fresh ID.

**Coverage:** 4/4 current-text segments covered by a kept reason, remap target, or proposed new reason

---
## xpo0019|ease-inequality-at-the-margins (Group G)

**Change type:** Enrichment/expansion — one insertion inside the lead sentence, two new segments.

**Dec 3 text:**

> the worst harms of inequality — destitution, exclusion — can be relieved without restructuring the whole distribution; targeted help respects both fairness and enterprise.

**Current (frozen) text:**

> the worst harms of inequality — destitution, exclusion, children going without — can be relieved without restructuring the whole distribution; targeted help respects both fairness and enterprise; a floor under everyone is achievable and popular where wholesale redistribution is neither; the safety net is the proven, incremental instrument.

**Decisions:**

- `R:xpo0019:ease-inequality-at-the-margins#1` — **REMAP**
  - Stage 1 text: "the worst harms of inequality — destitution, exclusion — can be relieved without restructuring the whole distribution"
  - New ID: `R:xpo0019:ease-inequality-at-the-margins#3` — tombstone `R:xpo0019:ease-inequality-at-the-margins#1`.
  - New text: "the worst harms of inequality — destitution, exclusion, children going without — can be relieved without restructuring the whole distribution"
  - Rationale: Insertion 'children going without' inside the preserved sentence (an added example in the em-dash list). Same claim, same referent. The Stage 1 text does not survive verbatim (the insertion breaks it), so it cannot be kept; it is remapped with a fresh ID and the old ID is tombstoned. (Clawdia: "insertion 'children going without' inside the preserved sentence".)

- `R:xpo0019:ease-inequality-at-the-margins#2` — **KEEP**
  - Stage 1 text: "targeted help respects both fairness and enterprise."
  - Keep exact ID and text.
  - Rationale: Survives verbatim in the current text, in order. Keep exact ID and text.

**Proposed new reasons** (fresh IDs continuing the pole's numbering):

- `R:xpo0019:ease-inequality-at-the-margins#4`: "a floor under everyone is achievable and popular where wholesale redistribution is neither."
  - Rationale: Added segment (semicolon split, one-per-clause); a distinct claim. Fresh ID.

- `R:xpo0019:ease-inequality-at-the-margins#5`: "the safety net is the proven, incremental instrument."
  - Rationale: Added segment (semicolon split, one-per-clause); a distinct claim. Fresh ID.

**Coverage:** 4/4 current-text segments covered by a kept reason, remap target, or proposed new reason

---
## xpo0021|industrial-policy-reshoring (Group G)

**Change type:** Enrichment/expansion — both reasons expanded in place, two new segments.

**Dec 3 text:**

> supply chains for chips, medicines and energy are security assets, and private cost-minimising will offshore them; deliberate policy rebuilt capacity before and can again.

**Current (frozen) text:**

> supply chains for chips, medicines and energy are security assets, and private cost-minimising will offshore them to the cheapest bidder; deliberate policy rebuilt capacity before — wartime mobilisation, the space race, SEMATECH — and can again; the market prices the next quarter, not the next war; a country that cannot make what it needs cannot defend what it has.

**Decisions:**

- `R:xpo0021:industrial-policy-reshoring#1` — **REMAP**
  - Stage 1 text: "supply chains for chips, medicines and energy are security assets, and private cost-minimising will offshore them"
  - New ID: `R:xpo0021:industrial-policy-reshoring#3` — tombstone `R:xpo0021:industrial-policy-reshoring#1`.
  - New text: "supply chains for chips, medicines and energy are security assets, and private cost-minimising will offshore them to the cheapest bidder"
  - Rationale: Same claim, same referent, expanded in place: 'to the cheapest bidder' is a prepositional phrase completing the verb 'offshore them' (specifying the destination), not a distinct claim — it cannot stand alone as a reason (it is a fragment, not a clause). It therefore folds into the remapped reason rather than becoming a fragmentary new reason. The Stage 1 text survives verbatim as a prefix, but the reason as a whole is expanded, so it takes a new ID and the old ID is tombstoned. (The mechanically reconciled poles contain no bare prepositional-phrase fragments; the only 'on'/'in'-led reasons are full clauses.)

- `R:xpo0021:industrial-policy-reshoring#2` — **REMAP**
  - Stage 1 text: "deliberate policy rebuilt capacity before and can again."
  - New ID: `R:xpo0021:industrial-policy-reshoring#4` — tombstone `R:xpo0021:industrial-policy-reshoring#2`.
  - New text: "deliberate policy rebuilt capacity before — wartime mobilisation, the space race, SEMATECH — and can again"
  - Rationale: Expanded with its examples (wartime mobilisation, the space race, SEMATECH) inserted as an em-dash parenthetical. Same claim, same referent. The Stage 1 text does not survive verbatim (the insertion breaks it), so it cannot be kept; it is remapped with a fresh ID and the old ID is tombstoned. (Clawdia: 'expanded with its examples'.)

**Proposed new reasons** (fresh IDs continuing the pole's numbering):

- `R:xpo0021:industrial-policy-reshoring#5`: "the market prices the next quarter, not the next war."
  - Rationale: Added segment (semicolon split, one-per-clause); a distinct claim. Fresh ID.

- `R:xpo0021:industrial-policy-reshoring#6`: "a country that cannot make what it needs cannot defend what it has."
  - Rationale: Added segment (semicolon split, one-per-clause); a distinct claim. Fresh ID.

**Coverage:** 4/4 current-text segments covered by a kept reason, remap target, or proposed new reason

---
## xpo0022|managed-competition (Group G)

**Change type:** Enrichment/expansion — one reason expanded with its instrument list, two new segments.

**Dec 3 text:**

> rivalry with China is long-term and must be competed in without tipping into war or self-harming rupture; guardrails keep competition bounded.

**Current (frozen) text:**

> rivalry with China is long-term and must be competed in without tipping into war or self-harming rupture; guardrails — export controls, dialogue channels, crisis hotlines — keep competition bounded; both economies are too intertwined to decouple without mutual damage; the goal is to outcompete, not to destroy.

**Decisions:**

- `R:xpo0022:managed-competition#1` — **KEEP**
  - Stage 1 text: "rivalry with China is long-term and must be competed in without tipping into war or self-harming rupture"
  - Keep exact ID and text.
  - Rationale: Survives verbatim in the current text, in order. Keep exact ID and text.

- `R:xpo0022:managed-competition#2` — **REMAP**
  - Stage 1 text: "guardrails keep competition bounded."
  - New ID: `R:xpo0022:managed-competition#3` — tombstone `R:xpo0022:managed-competition#2`.
  - New text: "guardrails — export controls, dialogue channels, crisis hotlines — keep competition bounded"
  - Rationale: Expanded with its instrument list (export controls, dialogue channels, crisis hotlines) inserted as an em-dash parenthetical. Same claim, same referent. The Stage 1 text does not survive verbatim, so it cannot be kept; it is remapped with a fresh ID and the old ID is tombstoned. (Clawdia: 'expanded with its instrument list'.)

**Proposed new reasons** (fresh IDs continuing the pole's numbering):

- `R:xpo0022:managed-competition#4`: "both economies are too intertwined to decouple without mutual damage."
  - Rationale: Added segment (semicolon split, one-per-clause); a distinct claim. Fresh ID.

- `R:xpo0022:managed-competition#5`: "the goal is to outcompete, not to destroy."
  - Rationale: Added segment (semicolon split, one-per-clause); a distinct claim. Fresh ID.

**Coverage:** 4/4 current-text segments covered by a kept reason, remap target, or proposed new reason

---
## xpo0022|selective-decoupling (Group G)

**Change type:** Enrichment/expansion — punctuation-only change to #1, two new segments.

**Dec 3 text:**

> dependence on a rival for strategic goods (chips, rare earths, medicines) is a vulnerability, while ordinary trade benefits both sides; separate the strategic, keep the rest.

**Current (frozen) text:**

> dependence on a rival for strategic goods — chips, rare earths, medicines — is a vulnerability, while ordinary trade benefits both sides; separate the strategic, keep the rest; a scalpel, not a sledgehammer, protects security without impoverishing consumers; total decoupling hands the rival a self-sufficiency programme and the US a supply shock.

**Decisions:**

- `R:xpo0022:selective-decoupling#1` — **REMAP**
  - Stage 1 text: "dependence on a rival for strategic goods (chips, rare earths, medicines) is a vulnerability, while ordinary trade benefits both sides"
  - New ID: `R:xpo0022:selective-decoupling#3` — tombstone `R:xpo0022:selective-decoupling#1`.
  - New text: "dependence on a rival for strategic goods — chips, rare earths, medicines — is a vulnerability, while ordinary trade benefits both sides"
  - Rationale: Parentheses became em dashes; punctuation only. Same claim, same referent, same wording otherwise. The Stage 1 text does not survive verbatim (the punctuation changed), so it cannot be kept; it is remapped with a fresh ID and the old ID is tombstoned. (Clawdia: 'parentheses became em dashes; punctuation only'. This follows the Sex receive-pole precedent: punctuation-only changes take new IDs, not keeps.)

- `R:xpo0022:selective-decoupling#2` — **KEEP**
  - Stage 1 text: "separate the strategic, keep the rest."
  - Keep exact ID and text.
  - Rationale: Survives verbatim in the current text, in order. Keep exact ID and text.

**Proposed new reasons** (fresh IDs continuing the pole's numbering):

- `R:xpo0022:selective-decoupling#4`: "a scalpel, not a sledgehammer, protects security without impoverishing consumers."
  - Rationale: Added segment (semicolon split, one-per-clause); a distinct claim. Fresh ID.

- `R:xpo0022:selective-decoupling#5`: "total decoupling hands the rival a self-sufficiency programme and the US a supply shock."
  - Rationale: Added segment (semicolon split, one-per-clause); a distinct claim. Fresh ID. (Text kept exactly as in the current text, including the British spelling 'programme'.)

**Coverage:** 4/4 current-text segments covered by a kept reason, remap target, or proposed new reason

---
## xpo0029|private-financing (Group G)

**Change type:** Enrichment/expansion — #1 reworded with the same claims; #2's standalone claim dropped (its substance survives only as a phrase inside #1's remap).

**Dec 3 text:**

> private insurance competes on price and plan design, and keeps medical decisions between patient, doctor and insurer rather than the state; public systems ration by queue.

**Current (frozen) text:**

> competing insurers discipline prices and plan design the way competition disciplines any market, and they keep medical decisions between patient, doctor and insurer rather than a state rationing board; the US system also concentrates the world's drug and device innovation because it pays for it.

**Decisions:**

- `R:xpo0029:private-financing#1` — **REMAP**
  - Stage 1 text: "private insurance competes on price and plan design, and keeps medical decisions between patient, doctor and insurer rather than the state"
  - New ID: `R:xpo0029:private-financing#3` — tombstone `R:xpo0029:private-financing#1`.
  - New text: "competing insurers discipline prices and plan design the way competition disciplines any market, and they keep medical decisions between patient, doctor and insurer rather than a state rationing board"
  - Rationale: Reworded with the same claims: 'private insurance competes on price and plan design' -> 'competing insurers discipline prices and plan design the way competition disciplines any market' (same claim: competition disciplines prices and plan design); 'keeps medical decisions between patient, doctor and insurer rather than the state' -> 'they keep medical decisions between patient, doctor and insurer rather than a state rationing board' (same claim, 'the state' specified as 'a state rationing board'). Same claims, same referents. The Stage 1 text does not survive verbatim, so it cannot be kept; it is remapped with a fresh ID and the old ID is tombstoned. (Clawdia: '#1 reworded with the same claims'.)

- `R:xpo0029:private-financing#2` — **RETIRE**
  - Stage 1 text: "public systems ration by queue."
  - Tombstone `R:xpo0029:private-financing#2`; no new ID for it.
  - Rationale: The standalone claim 'public systems ration by queue' has no trace as a separate reason in the current text. Its substance (the state rations care) survives only as the contrast phrase 'a state rationing board' embedded inside the remapped #1 — it is not a distinct segment, so there is no clear positional correspondence for a remap. Remapping #2 onto #3's text would put two IDs on one reason. The standalone rationing claim is therefore retired (tombstone #2, no new ID for it). JUDGMENT CALL — flagged for the reviewer: if the reviewer holds that the 'state rationing board' phrase is a faithful remap target for #2, the alternative is to remap #2 onto a separate reason carrying that phrase; but that would duplicate #3's text, so retire is the defensible call.

**Proposed new reasons** (fresh IDs continuing the pole's numbering):

- `R:xpo0029:private-financing#4`: "the US system also concentrates the world's drug and device innovation because it pays for it."
  - Rationale: Added segment (semicolon split, one-per-clause); a distinct claim. Fresh ID.

**Coverage:** 2/2 current-text segments covered by a kept reason, remap target, or proposed new reason

---
## xpo0029|guaranteed-coverage (Group G+R)

**Change type:** Enrichment/expansion — #1's lead claim intact but its remainder replaced; #2 is a dropped statistic (Group R).

**Dec 3 text:**

> illness is not a consumer choice, and a right to care means coverage cannot depend on income or employment; 8.0% of the US population had no health insurance in 2023 (US Census Bureau, 2024).

**Current (frozen) text:**

> illness is not a consumer choice, and no one shops for a heart attack; coverage tied to a job means a layoff or a job change can strip a family of care exactly when it is most vulnerable; and a guarantee ends the underwriting games — denials for pre-existing conditions and rescission — that left sick people uninsurable.

**Decisions:**

- `R:xpo0029:guaranteed-coverage#1` — **RETIRE** [SUPERSEDED DRAFT DECISION — the draft below said REMAP; Chatterine's semantic review (Jason agrees) overruled it: retire/reissue — the original combines involuntary illness and an explicit right to care independent of income/employment, and the replacement lead drops the rights claim, so partial correspondence is insufficient. See "Revisions applied" above.]
  - Stage 1 text: "illness is not a consumer choice, and a right to care means coverage cannot depend on income or employment"
  - Tombstone `R:xpo0029:guaranteed-coverage#1`; no new ID for it.
  - New text (fresh ID `R:xpo0029:guaranteed-coverage#3`): "illness is not a consumer choice, and no one shops for a heart attack"
  - Rationale (as applied): retire/reissue — the original combines involuntary illness and an explicit right to care independent of income/employment, the replacement lead drops the rights claim, partial correspondence insufficient. The draft rationale below is retained for the record but is SUPERSEDED: "The lead claim 'illness is not a consumer choice' survives verbatim and is the pole's core; the second clause is replaced by a vivid restatement of the same claim ('no one shops for a heart attack' illustrates that illness is not a consumer choice). Same claim, same referent, lead -> lead positional correspondence is clear. The rights framing ('a right to care means coverage cannot depend on income or employment') is dropped from the lead, but its substance — that coverage should not depend on employment — is carried forward in the new second segment (job-tied coverage stripping a family of care). This is a remap, not a retire: the core claim survives verbatim in the lead, unlike the Sex t0431/t0432 #2 case where a generic claim was replaced by an unrelated specific motivation. JUDGMENT CALL — flagged for the reviewer (Clawdia flagged this as 'partial correspondence' and asked YoBiche to confirm)."

- `R:xpo0029:guaranteed-coverage#2` — **RETIRE**
  - Stage 1 text: "8.0% of the US population had no health insurance in 2023 (US Census Bureau, 2024)."
  - Tombstone `R:xpo0029:guaranteed-coverage#2`; no new ID for it.
  - Rationale: The Census uninsured statistic was dropped by the enrichment; it has no trace in the current text. Retire (tombstone #2, no new ID for it). (Group R; Clawdia: 'propose retire'.)

**Proposed new reasons** (fresh IDs continuing the pole's numbering):

- `R:xpo0029:guaranteed-coverage#4`: "coverage tied to a job means a layoff or a job change can strip a family of care exactly when it is most vulnerable."
  - Rationale: Added segment (semicolon split, one-per-clause); a distinct claim. Fresh ID.

- `R:xpo0029:guaranteed-coverage#5`: "a guarantee ends the underwriting games — denials for pre-existing conditions and rescission — that left sick people uninsurable."
  - Rationale: Added segment (semicolon split, one-per-clause); a distinct claim. The leading 'and' is join glue and is stripped per the mechanical convention (cf. _gap_reasons). Fresh ID.

**Coverage:** 3/3 current-text segments covered by a kept reason, remap target, or proposed new reason

---
## xpo0030|negotiate-and-cap-prices (Group G)

**Change type:** Enrichment/expansion — #2 reworded and expanded, one new segment.

**Dec 3 text:**

> medicines are monopolies by patent, so the largest buyer should bargain like one; people ration insulin and cancer drugs at prices other countries do not pay.

**Current (frozen) text:**

> medicines are monopolies by patent, so the largest buyer should bargain like one; Americans ration insulin and cancer drugs at prices other countries do not pay, and the gap is a policy choice, not a law of nature; negotiation also gives the public a return on the basic research it funded.

**Decisions:**

- `R:xpo0030:negotiate-and-cap-prices#1` — **KEEP**
  - Stage 1 text: "medicines are monopolies by patent, so the largest buyer should bargain like one"
  - Keep exact ID and text.
  - Rationale: Survives verbatim in the current text, in order. Keep exact ID and text.

- `R:xpo0030:negotiate-and-cap-prices#2` — **REMAP**
  - Stage 1 text: "people ration insulin and cancer drugs at prices other countries do not pay."
  - New ID: `R:xpo0030:negotiate-and-cap-prices#3` — tombstone `R:xpo0030:negotiate-and-cap-prices#2`.
  - New text: "Americans ration insulin and cancer drugs at prices other countries do not pay, and the gap is a policy choice, not a law of nature"
  - Rationale: 'people ration' -> 'Americans ration' (same claim, the rationing population specified) + added ', and the gap is a policy choice, not a law of nature' (an expansion of the same claim: the price gap is a choice, not inevitable). Same claim, same referent. The Stage 1 text does not survive verbatim, so it cannot be kept; it is remapped with a fresh ID and the old ID is tombstoned. (Clawdia: "'people ration' -> 'Americans ration … and the gap is a policy choice, not a law of nature'")

**Proposed new reasons** (fresh IDs continuing the pole's numbering):

- `R:xpo0030:negotiate-and-cap-prices#4`: "negotiation also gives the public a return on the basic research it funded."
  - Rationale: Added segment (semicolon split, one-per-clause); a distinct claim. Fresh ID.

**Coverage:** 3/3 current-text segments covered by a kept reason, remap target, or proposed new reason

---
## xpo0014|strong-labor-protections (Group R)

**Change type:** Dropped statistic (Group R) + three new segments; #1 intact.

**Dec 3 text:**

> individual workers cannot bargain evenly with firms, so collective organisation is the counterweight that built middle-class wages and safety; union membership was 9.9% of US wage and salary workers in 2024, down from 20.1% in 1983 (US Bureau of Labor Statistics, 2025).

**Current (frozen) text:**

> individual workers cannot bargain evenly with firms, so collective organisation is the counterweight that built middle-class wages and safety; the decline of unions tracks the decline of the wage share almost exactly; protections — the right to organise, to strike, to a safe workplace — are what turned industrial jobs into middle-class lives; a labour market without countervailing power is a market where the employer sets the price of labour unilaterally.

**Decisions:**

- `R:xpo0014:strong-labor-protections#1` — **KEEP**
  - Stage 1 text: "individual workers cannot bargain evenly with firms, so collective organisation is the counterweight that built middle-class wages and safety"
  - Keep exact ID and text.
  - Rationale: Survives verbatim in the current text, in order. Keep exact ID and text.

- `R:xpo0014:strong-labor-protections#2` — **RETIRE**
  - Stage 1 text: "union membership was 9.9% of US wage and salary workers in 2024, down from 20.1% in 1983 (US Bureau of Labor Statistics, 2025)."
  - Tombstone `R:xpo0014:strong-labor-protections#2`; no new ID for it.
  - Rationale: The BLS union-membership statistic was dropped by the enrichment; it has no trace in the current text. Retire (tombstone #2, no new ID for it). (Group R; Clawdia: 'propose retire'.)

**Proposed new reasons** (fresh IDs continuing the pole's numbering):

- `R:xpo0014:strong-labor-protections#3`: "the decline of unions tracks the decline of the wage share almost exactly."
  - Rationale: Added segment (semicolon split, one-per-clause); a distinct claim. Fresh ID.

- `R:xpo0014:strong-labor-protections#4`: "protections — the right to organise, to strike, to a safe workplace — are what turned industrial jobs into middle-class lives."
  - Rationale: Added segment (semicolon split, one-per-clause); a distinct claim. Fresh ID.

- `R:xpo0014:strong-labor-protections#5`: "a labour market without countervailing power is a market where the employer sets the price of labour unilaterally."
  - Rationale: Added segment (semicolon split, one-per-clause); a distinct claim. Fresh ID.

**Coverage:** 4/4 current-text segments covered by a kept reason, remap target, or proposed new reason

---
## xpo0088|strengthen-alliances (Group R)

**Change type:** Dropped statistic (Group R) + two new segments; #1–#3 intact.

**Dec 3 text:**

> alliances multiply US power, deter aggression collectively and have kept great-power peace for decades; 23 of NATO's 32 allies met the 2%-of-GDP defence spending guideline in 2024 (NATO, 2024).

**Current (frozen) text:**

> alliances multiply US power, deter aggression collectively and have kept great-power peace for decades; an ally's army is a force the US does not have to raise itself; the alliance system is the cheapest deterrent ever built.

**Decisions:**

- `R:xpo0088:strengthen-alliances#1` — **KEEP**
  - Stage 1 text: "alliances multiply US power"
  - Keep exact ID and text.
  - Rationale: Survives verbatim in the current text, in order, as the first clause of the comma-joined lead segment. Keep exact ID and text. (Clawdia: "The pole's other three reasons survive verbatim (merged with commas)".)

- `R:xpo0088:strengthen-alliances#2` — **KEEP**
  - Stage 1 text: "deter aggression collectively"
  - Keep exact ID and text.
  - Rationale: Survives verbatim in the current text, in order, as the second clause of the comma-joined lead segment. Keep exact ID and text.

- `R:xpo0088:strengthen-alliances#3` — **KEEP**
  - Stage 1 text: "have kept great-power peace for decades"
  - Keep exact ID and text.
  - Rationale: Survives verbatim in the current text, in order, as the third clause of the comma-joined lead segment. Keep exact ID and text.

- `R:xpo0088:strengthen-alliances#4` — **RETIRE**
  - Stage 1 text: "23 of NATO's 32 allies met the 2%-of-GDP defence spending guideline in 2024 (NATO, 2024)."
  - Tombstone `R:xpo0088:strengthen-alliances#4`; no new ID for it.
  - Rationale: The NATO 2%-of-GDP statistic was dropped by the enrichment; it has no trace in the current text. Retire (tombstone #4, no new ID for it). (Group R; Clawdia: 'propose retire'.)

**Proposed new reasons** (fresh IDs continuing the pole's numbering):

- `R:xpo0088:strengthen-alliances#5`: "an ally's army is a force the US does not have to raise itself."
  - Rationale: Added segment (semicolon split, one-per-clause); a distinct claim. Fresh ID.

- `R:xpo0088:strengthen-alliances#6`: "the alliance system is the cheapest deterrent ever built."
  - Rationale: Added segment (semicolon split, one-per-clause); a distinct claim. Fresh ID.

**Coverage:** 5/5 current-text segments covered by a kept reason, remap target, or proposed new reason

---
## Tombstoned IDs (draft)

- `R:xpo0004:authoritarian-left-state-socialism#1`
- `R:xpo0014:strong-labor-protections#2`
- `R:xpo0018:balance-by-cutting-spending#1`
- `R:xpo0018:balance-by-cutting-spending#2`
- `R:xpo0018:manage-through-growth-fair-tax#2`
- `R:xpo0019:ease-inequality-at-the-margins#1`
- `R:xpo0021:industrial-policy-reshoring#1`
- `R:xpo0021:industrial-policy-reshoring#2`
- `R:xpo0022:managed-competition#2`
- `R:xpo0022:selective-decoupling#1`
- `R:xpo0029:guaranteed-coverage#1`
- `R:xpo0029:guaranteed-coverage#2`
- `R:xpo0029:private-financing#1`
- `R:xpo0029:private-financing#2`
- `R:xpo0030:negotiate-and-cap-prices#2`
- `R:xpo0088:strengthen-alliances#4`

Total: 16 IDs. These are never to be reused.
