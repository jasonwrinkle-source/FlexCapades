# Sex divergent poles — adjudication (FINAL)

**Adjudicator:** YoBiche. **Date:** 2026-12-06. **Status:** FINAL — all 21 Sex poles decided and APPLIED to the Stage 1 branches (FlexCapades + capades-skins). The 9 formerly-held poles were ruled by Jason (retire-and-reissue, Chatterine concurring, entry `CHATTERINE-2026-12-06-NINE-HELD-SEX-POLES-RULING`) and applied the same day; YoBiche owns the nine adjudications, not Clawdia. No merge, no deploy.

**Method:** Clawdia's reconcile-forward (`2026-12-06-clawdia-reasonlist-reconciliation-report.md`, Method + Groups R/G/J). Keep only if the Stage 1 text survives verbatim in the current (frozen) text, in order. Remap = the substance survives reworded/expanded, same claim and referent: new ID for the new text, tombstone the superseded old ID. Retire = no trace in the current text: tombstone, no new ID for it. Held-for-Jason = full rewrite where a remap would move existing user reason weights onto materially different wording, or correspondence is genuinely ambiguous. New text is segmented one-per-clause (semicolon split); join glue alone creates no reason; an added subordinate clause keeps its conjunction word where it carries the clause's meaning. New IDs continue each pole's numbering after the highest Stage 1 # (all poles here top out at #2, so new IDs start at #3). Tombstoned IDs are never reused. Ratings are never extended by inference; a missing rating means no position, not neutral.

## Outcome

- **12 poles DECIDED and APPLIED** (10 `receive` poles + Spontaneous / planned sex): 10 kept, 10 remapped, 4 retired. 14 IDs tombstoned (recorded in the reconciliation record's `tombstoned` list). Sex total reasons unchanged at that point (1,460): every remap is 1-for-1, every retire is offset by a new reason. (The Sex total is now 1,458, not 1,460, since the 9 held poles were applied — hotwife and stag went from 2 reasons to 1.) (Correction, 2026-12-06, after Chatterine's semantic review: t0431/t0432 #2 changed from remap to retire — the old generic irreplaceability claim has no faithful counterpart in the new specific motivation. The #4 reasons are unchanged as text; only their lineage changed.)
- **9 poles DECIDED by Jason's ruling and APPLIED** (Bull / Hotwife / Cuckold × 3, Cuckqueen / stag / vixen × 3, Sensual / primal / humiliation × 3): full rewrites of a generic template into role-specific prose. Jason ruled retire-and-reissue (Chatterine concurring on the semantic distinction): both old IDs tombstoned, fresh IDs (#3, #4; #3 only for hotwife and stag, single-sentence poles) for the new text, no transfer of weights from taxonomy/meta claims to specific motivations. 18 more IDs tombstoned (32 total). Pending Sex is now 0 — all 21 Sex poles adjudicated.
- **Validation:** tooling `validate` PASS (Sex: 709 exact, 0 enriched-prefix, 9 divergent, 12 reconciled); `check-links` PASS (freeze hashes match; reconciled coverage complete, including the 12 Sex poles); Node suites 10/10 PASS. Tooling + contract test updated so reconciled Sex poles are validated the same way as Polis (record consulted for both skins; per-skin added counts; retirements offset additions in the total). `--strict-source` still fails (27 pending: 18 Polis + 9 Sex) — the merge gate holds, as intended.
- **What changed in the tooling/test:** `packaging-scripts/taxonomy-integration.py` — `validate` now consults the reconciliation record for Sex as well as Polis (3 sites); `check-links` now verifies reconciled poles for both skins, skipping record keys whose topic is not in the current skin (was Polis-only, and crashed on Sex keys). `tests/taxonomy-integration.test.cjs` — per-skin added counts (Polis expectation uses Polis additions only); total expectation subtracts tombstoned IDs.

## The three groups (summary)

1. **The ten `receive` poles (t0326–t0337) — decided and applied.** Small edit, not an enrichment: the Dec 3 → current change is one word, "arrives" → "arrive" (subject-verb agreement on plural "themes"). #1 remapped to the corrected text (new ID #3, tombstone #1); #2 kept verbatim.
2. **Spontaneous / planned sex (t0431, t0432) — decided and applied.** Full rewrites of a generic template into specific content, but decidable: #1 retired (its substance — care, closeness, coming down after play, negotiable form — has no trace); #2 RETIRED (corrected after Chatterine's semantic review, 2026-12-06: the old generic irreplaceability claim — "nothing adjacent substitutes for it: the appeal is this practice itself" — has no faithful counterpart in the new specific motivation; a remap would transfer endorsement from a generic claim to a specific one). New IDs #3 (lead segment) and #4 (post-semicolon segment), both fresh.
3. **Cuckold family (t0281 × 3, t0406 × 3) + Sensual / primal / humiliation (t0408 × 3) — DECIDED by Jason's ruling and APPLIED (9 poles).** Full rewrites: the Dec 3 text is a generic template identical across sibling poles (topic name swapped); the current text is entirely new, role-specific prose. #1 is a meta-claim about the pole with no substantive counterpart; remapping it would move weights from a taxonomy claim onto experience claims, with no clear positional correspondence. #2 (the matching benefit) has no trace. Jason ruled retire-and-reissue for both (Chatterine concurring); the provisional segmentation below is now the applied reasonList, no longer provisional.

---
## t0281|bull — Bull / Hotwife / Cuckold (bull)

**Change type:** Enrichment/expansion - FULL REWRITE. Dec 3 text is a generic template (identical across the sibling poles, topic name swapped); current text is entirely new, role-specific prose. HELD FOR JASON (Group J pattern): remapping #1 would move weights from a taxonomy meta-claim onto specific experience claims, and positional correspondence is unclear. The proposed new reasons below are provisional segmentation of the current text, not applied.

**Dec 3 text:**

> holders say this pole names what actually draws them in bull / hotwife / cuckold; naming this pole separately lets partners match on it precisely instead of assuming everyone into bull / hotwife / cuckold wants the same thing from it.

**Current (frozen) text:**

> holders say being the bull puts being wanted by both partners in their hands — a couple chooses him for his desirability and invites him into their sex life, and the charge is in being the object of their shared fantasy; he performs without the emotional labor of a relationship, and the watching partner's desire to see him with his wife makes his own desirability feel confirmed rather than assumed.

**Current statistic:** In a survey of 4,175 US adults (Lehmiller, 2018, Tell Me What You Want), 58% of men, 33% of women and 45% of non-binary people had fantasized about cuckolding; the figure measures the shared fantasy category, not each specific role.

**Decisions:**

- `R:t0281:bull#1` — **HELD-FOR-JASON**
  - Stage 1 text: "holders say this pole names what actually draws them in bull / hotwife / cuckold"
  - Lean: **retire-and-reissue**.
  - Options: (a) Retire #1 and issue fresh IDs for the new text (lean); (b) Remap #1 onto the lead segment of the new text.
  - Rationale: Old #1 is a meta-claim about the pole ('this pole names what actually draws them'), not a claim about the role's appeal. The current text describes the appeal directly and specifically; it contains no statement about the pole naming anything. Remapping would move a user weight from a taxonomy claim onto an experience claim - materially different wording - and there is no clear positional correspondence (which of the new segments is 'the draw'?). The Dec 3 text is a generic template, identical across its sibling poles with only the topic name swapped; the current text is entirely new, role-specific prose. This is the Group J full-rewrite case: do not decide, hold for Jason.

- `R:t0281:bull#2` — **HELD-FOR-JASON**
  - Stage 1 text: "naming this pole separately lets partners match on it precisely instead of assuming everyone into bull / hotwife / cuckold wants the same thing from it."
  - Lean: **retire**.
  - Options: (a) Retire #2 (lean); (b) Remap #2 onto the new text.
  - Rationale: Old #2 claims a benefit of naming the pole separately ('lets partners match on it precisely instead of assuming everyone into [topic] wants the same thing from it'). The current text contains no discussion of naming, matching, or assuming - that claim was dropped entirely, no trace. Lean retire. Held rather than decided outright because the pole as a whole is a full rewrite and Jason rules the pole (Group J precedent: the whole pole's Stage 1 list stays untouched until he rules).

**Proposed new reasons** (fresh IDs continuing the pole's numbering):

- `R:t0281:bull#3`: "holders say being the bull puts being wanted by both partners in their hands — a couple chooses him for his desirability and invites him into their sex life, and the charge is in being the object of their shared fantasy"
  - Rationale: Proposed segmentation of the current text (semicolon split, one-per-clause). PROVISIONAL: IDs are proposed, not applied, pending Jason's ruling on the old IDs. If he rules retire-and-reissue, these become the new reasons; if he rules remap #1 onto the lead segment, the lead proposed ID becomes the remap target for #1.

- `R:t0281:bull#4`: "he performs without the emotional labor of a relationship, and the watching partner's desire to see him with his wife makes his own desirability feel confirmed rather than assumed."
  - Rationale: Proposed segmentation of the current text (semicolon split, one-per-clause). PROVISIONAL: IDs are proposed, not applied, pending Jason's ruling on the old IDs. If he rules retire-and-reissue, these become the new reasons; if he rules remap #1 onto the lead segment, the lead proposed ID becomes the remap target for #1.

**Coverage:** 2/2 current-text segments covered by a kept reason, remap target, or proposed new reason

---

## t0281|cuckold — Bull / Hotwife / Cuckold (cuckold)

**Change type:** Enrichment/expansion - FULL REWRITE. Dec 3 text is a generic template (identical across the sibling poles, topic name swapped); current text is entirely new, role-specific prose. HELD FOR JASON (Group J pattern): remapping #1 would move weights from a taxonomy meta-claim onto specific experience claims, and positional correspondence is unclear. The proposed new reasons below are provisional segmentation of the current text, not applied.

**Dec 3 text:**

> holders say this pole names what actually draws them in bull / hotwife / cuckold; naming this pole separately lets partners match on it precisely instead of assuming everyone into bull / hotwife / cuckold wants the same thing from it.

**Current (frozen) text:**

> holders say being the cuckold puts compersion in their hands — his partner's pleasure with another man becomes his own pleasure, and the jealousy that would poison an affair is transformed into erotic charge by his consent and his place in it; she comes back to him, and the watching (or knowing) makes him part of the sex rather than excluded from it.

**Current statistic:** In a survey of 4,175 US adults (Lehmiller, 2018, Tell Me What You Want), 58% of men, 33% of women and 45% of non-binary people had fantasized about cuckolding; the figure measures the shared fantasy category, not each specific role.

**Decisions:**

- `R:t0281:cuckold#1` — **HELD-FOR-JASON**
  - Stage 1 text: "holders say this pole names what actually draws them in bull / hotwife / cuckold"
  - Lean: **retire-and-reissue**.
  - Options: (a) Retire #1 and issue fresh IDs for the new text (lean); (b) Remap #1 onto the lead segment of the new text.
  - Rationale: Old #1 is a meta-claim about the pole ('this pole names what actually draws them'), not a claim about the role's appeal. The current text describes the appeal directly and specifically; it contains no statement about the pole naming anything. Remapping would move a user weight from a taxonomy claim onto an experience claim - materially different wording - and there is no clear positional correspondence (which of the new segments is 'the draw'?). The Dec 3 text is a generic template, identical across its sibling poles with only the topic name swapped; the current text is entirely new, role-specific prose. This is the Group J full-rewrite case: do not decide, hold for Jason.

- `R:t0281:cuckold#2` — **HELD-FOR-JASON**
  - Stage 1 text: "naming this pole separately lets partners match on it precisely instead of assuming everyone into bull / hotwife / cuckold wants the same thing from it."
  - Lean: **retire**.
  - Options: (a) Retire #2 (lean); (b) Remap #2 onto the new text.
  - Rationale: Old #2 claims a benefit of naming the pole separately ('lets partners match on it precisely instead of assuming everyone into [topic] wants the same thing from it'). The current text contains no discussion of naming, matching, or assuming - that claim was dropped entirely, no trace. Lean retire. Held rather than decided outright because the pole as a whole is a full rewrite and Jason rules the pole (Group J precedent: the whole pole's Stage 1 list stays untouched until he rules).

**Proposed new reasons** (fresh IDs continuing the pole's numbering):

- `R:t0281:cuckold#3`: "holders say being the cuckold puts compersion in their hands — his partner's pleasure with another man becomes his own pleasure, and the jealousy that would poison an affair is transformed into erotic charge by his consent and his place in it"
  - Rationale: Proposed segmentation of the current text (semicolon split, one-per-clause). PROVISIONAL: IDs are proposed, not applied, pending Jason's ruling on the old IDs. If he rules retire-and-reissue, these become the new reasons; if he rules remap #1 onto the lead segment, the lead proposed ID becomes the remap target for #1.

- `R:t0281:cuckold#4`: "she comes back to him, and the watching (or knowing) makes him part of the sex rather than excluded from it."
  - Rationale: Proposed segmentation of the current text (semicolon split, one-per-clause). PROVISIONAL: IDs are proposed, not applied, pending Jason's ruling on the old IDs. If he rules retire-and-reissue, these become the new reasons; if he rules remap #1 onto the lead segment, the lead proposed ID becomes the remap target for #1.

**Coverage:** 2/2 current-text segments covered by a kept reason, remap target, or proposed new reason

---

## t0281|hotwife — Bull / Hotwife / Cuckold (hotwife)

**Change type:** Enrichment/expansion - FULL REWRITE. Dec 3 text is a generic template (identical across the sibling poles, topic name swapped); current text is entirely new, role-specific prose. HELD FOR JASON (Group J pattern): remapping #1 would move weights from a taxonomy meta-claim onto specific experience claims, and positional correspondence is unclear. The proposed new reasons below are provisional segmentation of the current text, not applied.

**Dec 3 text:**

> holders say this pole names what actually draws them in bull / hotwife / cuckold; naming this pole separately lets partners match on it precisely instead of assuming everyone into bull / hotwife / cuckold wants the same thing from it.

**Current (frozen) text:**

> holders say being the hotwife puts being desired by two men at once in her hands — her partner's blessing turns what would be transgression into sanctioned freedom, and the charge is in being the center of attention: chosen by the bull, watched or known about by her partner, with the sex itself and the being-wanted both heightened by the arrangement.

**Current statistic:** In a survey of 4,175 US adults (Lehmiller, 2018, Tell Me What You Want), 58% of men, 33% of women and 45% of non-binary people had fantasized about cuckolding; the figure measures the shared fantasy category, not each specific role.

**Decisions:**

- `R:t0281:hotwife#1` — **HELD-FOR-JASON**
  - Stage 1 text: "holders say this pole names what actually draws them in bull / hotwife / cuckold"
  - Lean: **retire-and-reissue**.
  - Options: (a) Retire #1 and issue fresh IDs for the new text (lean); (b) Remap #1 onto the lead segment of the new text.
  - Rationale: Old #1 is a meta-claim about the pole ('this pole names what actually draws them'), not a claim about the role's appeal. The current text describes the appeal directly and specifically; it contains no statement about the pole naming anything. Remapping would move a user weight from a taxonomy claim onto an experience claim - materially different wording - and there is no clear positional correspondence (which of the new segments is 'the draw'?). The Dec 3 text is a generic template, identical across its sibling poles with only the topic name swapped; the current text is entirely new, role-specific prose. This is the Group J full-rewrite case: do not decide, hold for Jason.

- `R:t0281:hotwife#2` — **HELD-FOR-JASON**
  - Stage 1 text: "naming this pole separately lets partners match on it precisely instead of assuming everyone into bull / hotwife / cuckold wants the same thing from it."
  - Lean: **retire**.
  - Options: (a) Retire #2 (lean); (b) Remap #2 onto the new text.
  - Rationale: Old #2 claims a benefit of naming the pole separately ('lets partners match on it precisely instead of assuming everyone into [topic] wants the same thing from it'). The current text contains no discussion of naming, matching, or assuming - that claim was dropped entirely, no trace. Lean retire. Held rather than decided outright because the pole as a whole is a full rewrite and Jason rules the pole (Group J precedent: the whole pole's Stage 1 list stays untouched until he rules).

**Proposed new reasons** (fresh IDs continuing the pole's numbering):

- `R:t0281:hotwife#3`: "holders say being the hotwife puts being desired by two men at once in her hands — her partner's blessing turns what would be transgression into sanctioned freedom, and the charge is in being the center of attention: chosen by the bull, watched or known about by her partner, with the sex itself and the being-wanted both heightened by the arrangement."
  - Rationale: Proposed segmentation of the current text (semicolon split, one-per-clause). PROVISIONAL: IDs are proposed, not applied, pending Jason's ruling on the old IDs. If he rules retire-and-reissue, these become the new reasons; if he rules remap #1 onto the lead segment, the lead proposed ID becomes the remap target for #1.

**Coverage:** 1/1 current-text segments covered by a kept reason, remap target, or proposed new reason

---

## t0326|receive — Orgasm control (receive)

**Change type:** Small edit, not an enrichment. The Dec 3 -> current change is a single word: 'arrives' -> 'arrive' (subject-verb agreement on plural 'themes'). No material added, nothing dropped. The pole reconciles with a remap of #1 and a keep of #2; 100% of the current text is covered.

**Dec 3 text:**

> holders say receiving orgasm control lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrives as something done to and for them, inside limits they negotiated; being the focus of a partner's full attention is itself the draw: they feel chosen, wanted and cared for in the receiving, not merely acted on.

**Current (frozen) text:**

> holders say receiving orgasm control lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrive as something done to and for them, inside limits they negotiated; being the focus of a partner's full attention is itself the draw: they feel chosen, wanted and cared for in the receiving, not merely acted on.

**Current statistic:** In a 2015 survey of 1,580 women recruited from the kink community (Rehor, Archives of Sexual Behavior 44:825–836), 64.75% had done to and/or had done to them an act in the "Deprivation" category — defined in the questionnaire as forced chastity, blindfold, bathroom-use control, orgasm control, and sensory deprivation — and 72.03% had participated in the category in any form (doing, receiving, or observing). This is a lumped category, not a rate for this topic alone.

**Decisions:**

- `R:t0326:receive#1` — **REMAP**
  - Stage 1 text: "holders say receiving orgasm control lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrives as something done to and for them, inside limits they negotiated"
  - New ID: `R:t0326:receive#3` — tombstone `R:t0326:receive#1`.
  - New text: "holders say receiving orgasm control lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrive as something done to and for them, inside limits they negotiated"
  - Rationale: One-word grammar correction only: 'themes arrives' -> 'themes arrive' (subject-verb agreement; 'themes' is plural). Same claim, same referent, same wording otherwise. The Stage 1 text does not survive verbatim, so it cannot be kept; it is remapped to the corrected text with a fresh ID and the old ID is tombstoned. This is the Group G pattern (Clawdia: one-word insertion and punctuation-only changes take new IDs, not keeps).

- `R:t0326:receive#2` — **KEEP**
  - Stage 1 text: "being the focus of a partner's full attention is itself the draw: they feel chosen, wanted and cared for in the receiving, not merely acted on."
  - Keep exact ID and text.
  - Rationale: Survives verbatim in the current text, in order (post-semicolon clause, trailing period intact). Keep exact ID and text.

**Proposed new reasons:** none — no added material beyond the remap.

**Coverage:** 2/2 current-text segments covered by a kept reason, remap target, or proposed new reason

---

## t0327|receive — Orgasm denial (receive)

**Change type:** Small edit, not an enrichment. The Dec 3 -> current change is a single word: 'arrives' -> 'arrive' (subject-verb agreement on plural 'themes'). No material added, nothing dropped. The pole reconciles with a remap of #1 and a keep of #2; 100% of the current text is covered.

**Dec 3 text:**

> holders say receiving orgasm denial lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrives as something done to and for them, inside limits they negotiated; being the focus of a partner's full attention is itself the draw: they feel chosen, wanted and cared for in the receiving, not merely acted on.

**Current (frozen) text:**

> holders say receiving orgasm denial lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrive as something done to and for them, inside limits they negotiated; being the focus of a partner's full attention is itself the draw: they feel chosen, wanted and cared for in the receiving, not merely acted on.

**Current statistic:** In a 2015 survey of 1,580 women recruited from the kink community (Rehor, Archives of Sexual Behavior 44:825–836), 64.75% had done to and/or had done to them an act in the "Deprivation" category — defined in the questionnaire as forced chastity, blindfold, bathroom-use control, orgasm control, and sensory deprivation — and 72.03% had participated in the category in any form (doing, receiving, or observing). This is a lumped category, not a rate for this topic alone.

**Decisions:**

- `R:t0327:receive#1` — **REMAP**
  - Stage 1 text: "holders say receiving orgasm denial lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrives as something done to and for them, inside limits they negotiated"
  - New ID: `R:t0327:receive#3` — tombstone `R:t0327:receive#1`.
  - New text: "holders say receiving orgasm denial lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrive as something done to and for them, inside limits they negotiated"
  - Rationale: One-word grammar correction only: 'themes arrives' -> 'themes arrive' (subject-verb agreement; 'themes' is plural). Same claim, same referent, same wording otherwise. The Stage 1 text does not survive verbatim, so it cannot be kept; it is remapped to the corrected text with a fresh ID and the old ID is tombstoned. This is the Group G pattern (Clawdia: one-word insertion and punctuation-only changes take new IDs, not keeps).

- `R:t0327:receive#2` — **KEEP**
  - Stage 1 text: "being the focus of a partner's full attention is itself the draw: they feel chosen, wanted and cared for in the receiving, not merely acted on."
  - Keep exact ID and text.
  - Rationale: Survives verbatim in the current text, in order (post-semicolon clause, trailing period intact). Keep exact ID and text.

**Proposed new reasons:** none — no added material beyond the remap.

**Coverage:** 2/2 current-text segments covered by a kept reason, remap target, or proposed new reason

---

## t0328|receive — Chastity (receive)

**Change type:** Small edit, not an enrichment. The Dec 3 -> current change is a single word: 'arrives' -> 'arrive' (subject-verb agreement on plural 'themes'). No material added, nothing dropped. The pole reconciles with a remap of #1 and a keep of #2; 100% of the current text is covered.

**Dec 3 text:**

> holders say receiving chastity lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrives as something done to and for them, inside limits they negotiated; being the focus of a partner's full attention is itself the draw: they feel chosen, wanted and cared for in the receiving, not merely acted on.

**Current (frozen) text:**

> holders say receiving chastity lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrive as something done to and for them, inside limits they negotiated; being the focus of a partner's full attention is itself the draw: they feel chosen, wanted and cared for in the receiving, not merely acted on.

**Current statistic:** In a 2015 survey of 1,580 women recruited from the kink community (Rehor, Archives of Sexual Behavior 44:825–836), 64.75% had done to and/or had done to them an act in the "Deprivation" category — defined in the questionnaire as forced chastity, blindfold, bathroom-use control, orgasm control, and sensory deprivation — and 72.03% had participated in the category in any form (doing, receiving, or observing). This is a lumped category, not a rate for this topic alone.

**Decisions:**

- `R:t0328:receive#1` — **REMAP**
  - Stage 1 text: "holders say receiving chastity lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrives as something done to and for them, inside limits they negotiated"
  - New ID: `R:t0328:receive#3` — tombstone `R:t0328:receive#1`.
  - New text: "holders say receiving chastity lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrive as something done to and for them, inside limits they negotiated"
  - Rationale: One-word grammar correction only: 'themes arrives' -> 'themes arrive' (subject-verb agreement; 'themes' is plural). Same claim, same referent, same wording otherwise. The Stage 1 text does not survive verbatim, so it cannot be kept; it is remapped to the corrected text with a fresh ID and the old ID is tombstoned. This is the Group G pattern (Clawdia: one-word insertion and punctuation-only changes take new IDs, not keeps).

- `R:t0328:receive#2` — **KEEP**
  - Stage 1 text: "being the focus of a partner's full attention is itself the draw: they feel chosen, wanted and cared for in the receiving, not merely acted on."
  - Keep exact ID and text.
  - Rationale: Survives verbatim in the current text, in order (post-semicolon clause, trailing period intact). Keep exact ID and text.

**Proposed new reasons:** none — no added material beyond the remap.

**Coverage:** 2/2 current-text segments covered by a kept reason, remap target, or proposed new reason

---

## t0329|receive — Edging (receive)

**Change type:** Small edit, not an enrichment. The Dec 3 -> current change is a single word: 'arrives' -> 'arrive' (subject-verb agreement on plural 'themes'). No material added, nothing dropped. The pole reconciles with a remap of #1 and a keep of #2; 100% of the current text is covered.

**Dec 3 text:**

> holders say receiving edging lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrives as something done to and for them, inside limits they negotiated; being the focus of a partner's full attention is itself the draw: they feel chosen, wanted and cared for in the receiving, not merely acted on.

**Current (frozen) text:**

> holders say receiving edging lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrive as something done to and for them, inside limits they negotiated; being the focus of a partner's full attention is itself the draw: they feel chosen, wanted and cared for in the receiving, not merely acted on.

**Current statistic:** In a 2024 Italian survey of 723 women who have sex with women (Sexual Medicine 12(2):qfae017), 27.0% reported having ever tried "edge play/orgasm control" in their lifetime; the item lumps edge play with orgasm control, and the sample is Italian women who have sex with women, not the general population.

**Decisions:**

- `R:t0329:receive#1` — **REMAP**
  - Stage 1 text: "holders say receiving edging lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrives as something done to and for them, inside limits they negotiated"
  - New ID: `R:t0329:receive#3` — tombstone `R:t0329:receive#1`.
  - New text: "holders say receiving edging lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrive as something done to and for them, inside limits they negotiated"
  - Rationale: One-word grammar correction only: 'themes arrives' -> 'themes arrive' (subject-verb agreement; 'themes' is plural). Same claim, same referent, same wording otherwise. The Stage 1 text does not survive verbatim, so it cannot be kept; it is remapped to the corrected text with a fresh ID and the old ID is tombstoned. This is the Group G pattern (Clawdia: one-word insertion and punctuation-only changes take new IDs, not keeps).

- `R:t0329:receive#2` — **KEEP**
  - Stage 1 text: "being the focus of a partner's full attention is itself the draw: they feel chosen, wanted and cared for in the receiving, not merely acted on."
  - Keep exact ID and text.
  - Rationale: Survives verbatim in the current text, in order (post-semicolon clause, trailing period intact). Keep exact ID and text.

**Proposed new reasons:** none — no added material beyond the remap.

**Coverage:** 2/2 current-text segments covered by a kept reason, remap target, or proposed new reason

---

## t0330|receive — Teasing (receive)

**Change type:** Small edit, not an enrichment. The Dec 3 -> current change is a single word: 'arrives' -> 'arrive' (subject-verb agreement on plural 'themes'). No material added, nothing dropped. The pole reconciles with a remap of #1 and a keep of #2; 100% of the current text is covered.

**Dec 3 text:**

> holders say receiving teasing lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrives as something done to and for them, inside limits they negotiated; being the focus of a partner's full attention is itself the draw: they feel chosen, wanted and cared for in the receiving, not merely acted on.

**Current (frozen) text:**

> holders say receiving teasing lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrive as something done to and for them, inside limits they negotiated; being the focus of a partner's full attention is itself the draw: they feel chosen, wanted and cared for in the receiving, not merely acted on.

**Current statistic:** No reliable statistic found.

**Decisions:**

- `R:t0330:receive#1` — **REMAP**
  - Stage 1 text: "holders say receiving teasing lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrives as something done to and for them, inside limits they negotiated"
  - New ID: `R:t0330:receive#3` — tombstone `R:t0330:receive#1`.
  - New text: "holders say receiving teasing lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrive as something done to and for them, inside limits they negotiated"
  - Rationale: One-word grammar correction only: 'themes arrives' -> 'themes arrive' (subject-verb agreement; 'themes' is plural). Same claim, same referent, same wording otherwise. The Stage 1 text does not survive verbatim, so it cannot be kept; it is remapped to the corrected text with a fresh ID and the old ID is tombstoned. This is the Group G pattern (Clawdia: one-word insertion and punctuation-only changes take new IDs, not keeps).

- `R:t0330:receive#2` — **KEEP**
  - Stage 1 text: "being the focus of a partner's full attention is itself the draw: they feel chosen, wanted and cared for in the receiving, not merely acted on."
  - Keep exact ID and text.
  - Rationale: Survives verbatim in the current text, in order (post-semicolon clause, trailing period intact). Keep exact ID and text.

**Proposed new reasons:** none — no added material beyond the remap.

**Coverage:** 2/2 current-text segments covered by a kept reason, remap target, or proposed new reason

---

## t0331|receive — Breeding / pregnancy fantasy (receive)

**Change type:** Small edit, not an enrichment. The Dec 3 -> current change is a single word: 'arrives' -> 'arrive' (subject-verb agreement on plural 'themes'). No material added, nothing dropped. The pole reconciles with a remap of #1 and a keep of #2; 100% of the current text is covered.

**Dec 3 text:**

> holders say receiving breeding / pregnancy fantasy lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrives as something done to and for them, inside limits they negotiated; being the focus of a partner's full attention is itself the draw: they feel chosen, wanted and cared for in the receiving, not merely acted on.

**Current (frozen) text:**

> holders say receiving breeding / pregnancy fantasy lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrive as something done to and for them, inside limits they negotiated; being the focus of a partner's full attention is itself the draw: they feel chosen, wanted and cared for in the receiving, not merely acted on.

**Current statistic:** No reliable statistic found.

**Decisions:**

- `R:t0331:receive#1` — **REMAP**
  - Stage 1 text: "holders say receiving breeding / pregnancy fantasy lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrives as something done to and for them, inside limits they negotiated"
  - New ID: `R:t0331:receive#3` — tombstone `R:t0331:receive#1`.
  - New text: "holders say receiving breeding / pregnancy fantasy lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrive as something done to and for them, inside limits they negotiated"
  - Rationale: One-word grammar correction only: 'themes arrives' -> 'themes arrive' (subject-verb agreement; 'themes' is plural). Same claim, same referent, same wording otherwise. The Stage 1 text does not survive verbatim, so it cannot be kept; it is remapped to the corrected text with a fresh ID and the old ID is tombstoned. This is the Group G pattern (Clawdia: one-word insertion and punctuation-only changes take new IDs, not keeps).

- `R:t0331:receive#2` — **KEEP**
  - Stage 1 text: "being the focus of a partner's full attention is itself the draw: they feel chosen, wanted and cared for in the receiving, not merely acted on."
  - Keep exact ID and text.
  - Rationale: Survives verbatim in the current text, in order (post-semicolon clause, trailing period intact). Keep exact ID and text.

**Proposed new reasons:** none — no added material beyond the remap.

**Coverage:** 2/2 current-text segments covered by a kept reason, remap target, or proposed new reason

---

## t0333|receive — Oviposition fantasy (receive)

**Change type:** Small edit, not an enrichment. The Dec 3 -> current change is a single word: 'arrives' -> 'arrive' (subject-verb agreement on plural 'themes'). No material added, nothing dropped. The pole reconciles with a remap of #1 and a keep of #2; 100% of the current text is covered.

**Dec 3 text:**

> holders say receiving oviposition fantasy lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrives as something done to and for them, inside limits they negotiated; being the focus of a partner's full attention is itself the draw: they feel chosen, wanted and cared for in the receiving, not merely acted on.

**Current (frozen) text:**

> holders say receiving oviposition fantasy lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrive as something done to and for them, inside limits they negotiated; being the focus of a partner's full attention is itself the draw: they feel chosen, wanted and cared for in the receiving, not merely acted on.

**Current statistic:** No reliable statistic found.

**Decisions:**

- `R:t0333:receive#1` — **REMAP**
  - Stage 1 text: "holders say receiving oviposition fantasy lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrives as something done to and for them, inside limits they negotiated"
  - New ID: `R:t0333:receive#3` — tombstone `R:t0333:receive#1`.
  - New text: "holders say receiving oviposition fantasy lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrive as something done to and for them, inside limits they negotiated"
  - Rationale: One-word grammar correction only: 'themes arrives' -> 'themes arrive' (subject-verb agreement; 'themes' is plural). Same claim, same referent, same wording otherwise. The Stage 1 text does not survive verbatim, so it cannot be kept; it is remapped to the corrected text with a fresh ID and the old ID is tombstoned. This is the Group G pattern (Clawdia: one-word insertion and punctuation-only changes take new IDs, not keeps).

- `R:t0333:receive#2` — **KEEP**
  - Stage 1 text: "being the focus of a partner's full attention is itself the draw: they feel chosen, wanted and cared for in the receiving, not merely acted on."
  - Keep exact ID and text.
  - Rationale: Survives verbatim in the current text, in order (post-semicolon clause, trailing period intact). Keep exact ID and text.

**Proposed new reasons:** none — no added material beyond the remap.

**Coverage:** 2/2 current-text segments covered by a kept reason, remap target, or proposed new reason

---

## t0335|receive — Cock Milking (receive)

**Change type:** Small edit, not an enrichment. The Dec 3 -> current change is a single word: 'arrives' -> 'arrive' (subject-verb agreement on plural 'themes'). No material added, nothing dropped. The pole reconciles with a remap of #1 and a keep of #2; 100% of the current text is covered.

**Dec 3 text:**

> holders say receiving cock milking lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrives as something done to and for them, inside limits they negotiated; being the focus of a partner's full attention is itself the draw: they feel chosen, wanted and cared for in the receiving, not merely acted on.

**Current (frozen) text:**

> holders say receiving cock milking lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrive as something done to and for them, inside limits they negotiated; being the focus of a partner's full attention is itself the draw: they feel chosen, wanted and cared for in the receiving, not merely acted on.

**Current statistic:** 441,938 FetLife members list cock milking as a fetish (FetLife count, not a population prevalence).

**Decisions:**

- `R:t0335:receive#1` — **REMAP**
  - Stage 1 text: "holders say receiving cock milking lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrives as something done to and for them, inside limits they negotiated"
  - New ID: `R:t0335:receive#3` — tombstone `R:t0335:receive#1`.
  - New text: "holders say receiving cock milking lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrive as something done to and for them, inside limits they negotiated"
  - Rationale: One-word grammar correction only: 'themes arrives' -> 'themes arrive' (subject-verb agreement; 'themes' is plural). Same claim, same referent, same wording otherwise. The Stage 1 text does not survive verbatim, so it cannot be kept; it is remapped to the corrected text with a fresh ID and the old ID is tombstoned. This is the Group G pattern (Clawdia: one-word insertion and punctuation-only changes take new IDs, not keeps).

- `R:t0335:receive#2` — **KEEP**
  - Stage 1 text: "being the focus of a partner's full attention is itself the draw: they feel chosen, wanted and cared for in the receiving, not merely acted on."
  - Keep exact ID and text.
  - Rationale: Survives verbatim in the current text, in order (post-semicolon clause, trailing period intact). Keep exact ID and text.

**Proposed new reasons:** none — no added material beyond the remap.

**Coverage:** 2/2 current-text segments covered by a kept reason, remap target, or proposed new reason

---

## t0336|receive — Tease & Denial (receive)

**Change type:** Small edit, not an enrichment. The Dec 3 -> current change is a single word: 'arrives' -> 'arrive' (subject-verb agreement on plural 'themes'). No material added, nothing dropped. The pole reconciles with a remap of #1 and a keep of #2; 100% of the current text is covered.

**Dec 3 text:**

> holders say receiving tease & denial lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrives as something done to and for them, inside limits they negotiated; being the focus of a partner's full attention is itself the draw: they feel chosen, wanted and cared for in the receiving, not merely acted on.

**Current (frozen) text:**

> holders say receiving tease & denial lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrive as something done to and for them, inside limits they negotiated; being the focus of a partner's full attention is itself the draw: they feel chosen, wanted and cared for in the receiving, not merely acted on.

**Current statistic:** In a 2015 survey of 1,580 women recruited from the kink community (Rehor, Archives of Sexual Behavior 44:825–836), 64.75% had done to and/or had done to them an act in the "Deprivation" category — defined in the questionnaire as forced chastity, blindfold, bathroom-use control, orgasm control, and sensory deprivation — and 72.03% had participated in the category in any form (doing, receiving, or observing). This is a lumped category, not a rate for this topic alone.

**Decisions:**

- `R:t0336:receive#1` — **REMAP**
  - Stage 1 text: "holders say receiving tease & denial lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrives as something done to and for them, inside limits they negotiated"
  - New ID: `R:t0336:receive#3` — tombstone `R:t0336:receive#1`.
  - New text: "holders say receiving tease & denial lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrive as something done to and for them, inside limits they negotiated"
  - Rationale: One-word grammar correction only: 'themes arrives' -> 'themes arrive' (subject-verb agreement; 'themes' is plural). Same claim, same referent, same wording otherwise. The Stage 1 text does not survive verbatim, so it cannot be kept; it is remapped to the corrected text with a fresh ID and the old ID is tombstoned. This is the Group G pattern (Clawdia: one-word insertion and punctuation-only changes take new IDs, not keeps).

- `R:t0336:receive#2` — **KEEP**
  - Stage 1 text: "being the focus of a partner's full attention is itself the draw: they feel chosen, wanted and cared for in the receiving, not merely acted on."
  - Keep exact ID and text.
  - Rationale: Survives verbatim in the current text, in order (post-semicolon clause, trailing period intact). Keep exact ID and text.

**Proposed new reasons:** none — no added material beyond the remap.

**Coverage:** 2/2 current-text segments covered by a kept reason, remap target, or proposed new reason

---

## t0337|receive — Anal Chastity (receive)

**Change type:** Small edit, not an enrichment. The Dec 3 -> current change is a single word: 'arrives' -> 'arrive' (subject-verb agreement on plural 'themes'). No material added, nothing dropped. The pole reconciles with a remap of #1 and a keep of #2; 100% of the current text is covered.

**Dec 3 text:**

> holders say receiving anal chastity lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrives as something done to and for them, inside limits they negotiated; being the focus of a partner's full attention is itself the draw: they feel chosen, wanted and cared for in the receiving, not merely acted on.

**Current (frozen) text:**

> holders say receiving anal chastity lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrive as something done to and for them, inside limits they negotiated; being the focus of a partner's full attention is itself the draw: they feel chosen, wanted and cared for in the receiving, not merely acted on.

**Current statistic:** 33,592 FetLife members list anal chastity as a fetish (FetLife count, not a population prevalence).

**Decisions:**

- `R:t0337:receive#1` — **REMAP**
  - Stage 1 text: "holders say receiving anal chastity lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrives as something done to and for them, inside limits they negotiated"
  - New ID: `R:t0337:receive#3` — tombstone `R:t0337:receive#1`.
  - New text: "holders say receiving anal chastity lets them stop directing and simply feel — orgasm, denial, control and fertility themes arrive as something done to and for them, inside limits they negotiated"
  - Rationale: One-word grammar correction only: 'themes arrives' -> 'themes arrive' (subject-verb agreement; 'themes' is plural). Same claim, same referent, same wording otherwise. The Stage 1 text does not survive verbatim, so it cannot be kept; it is remapped to the corrected text with a fresh ID and the old ID is tombstoned. This is the Group G pattern (Clawdia: one-word insertion and punctuation-only changes take new IDs, not keeps).

- `R:t0337:receive#2` — **KEEP**
  - Stage 1 text: "being the focus of a partner's full attention is itself the draw: they feel chosen, wanted and cared for in the receiving, not merely acted on."
  - Keep exact ID and text.
  - Rationale: Survives verbatim in the current text, in order (post-semicolon clause, trailing period intact). Keep exact ID and text.

**Proposed new reasons:** none — no added material beyond the remap.

**Coverage:** 2/2 current-text segments covered by a kept reason, remap target, or proposed new reason

---

## t0406|cuckqueen — Cuckqueen / stag / vixen (cuckqueen)

**Change type:** Enrichment/expansion - FULL REWRITE. Dec 3 text is a generic template (identical across the sibling poles, topic name swapped); current text is entirely new, role-specific prose. HELD FOR JASON (Group J pattern): remapping #1 would move weights from a taxonomy meta-claim onto specific experience claims, and positional correspondence is unclear. The proposed new reasons below are provisional segmentation of the current text, not applied.

**Dec 3 text:**

> holders say this pole names what actually draws them in cuckqueen / stag / vixen; naming this pole separately lets partners match on it precisely instead of assuming everyone into cuckqueen / stag / vixen wants the same thing from it.

**Current (frozen) text:**

> holders say being the cuckqueen puts compersion in her hands — her partner's pleasure with another woman becomes her own pleasure, and the jealousy that would poison an affair is transformed into erotic charge by her consent and her place in it; he comes back to her, and the watching (or knowing) makes her part of the sex rather than excluded from it.

**Current statistic:** In a survey of 4,175 US adults (Lehmiller, 2018, Tell Me What You Want), 58% of men, 33% of women and 45% of non-binary people had fantasized about cuckolding; the figure measures the shared fantasy category, not each specific role.

**Decisions:**

- `R:t0406:cuckqueen#1` — **HELD-FOR-JASON**
  - Stage 1 text: "holders say this pole names what actually draws them in cuckqueen / stag / vixen"
  - Lean: **retire-and-reissue**.
  - Options: (a) Retire #1 and issue fresh IDs for the new text (lean); (b) Remap #1 onto the lead segment of the new text.
  - Rationale: Old #1 is a meta-claim about the pole ('this pole names what actually draws them'), not a claim about the role's appeal. The current text describes the appeal directly and specifically; it contains no statement about the pole naming anything. Remapping would move a user weight from a taxonomy claim onto an experience claim - materially different wording - and there is no clear positional correspondence (which of the new segments is 'the draw'?). The Dec 3 text is a generic template, identical across its sibling poles with only the topic name swapped; the current text is entirely new, role-specific prose. This is the Group J full-rewrite case: do not decide, hold for Jason.

- `R:t0406:cuckqueen#2` — **HELD-FOR-JASON**
  - Stage 1 text: "naming this pole separately lets partners match on it precisely instead of assuming everyone into cuckqueen / stag / vixen wants the same thing from it."
  - Lean: **retire**.
  - Options: (a) Retire #2 (lean); (b) Remap #2 onto the new text.
  - Rationale: Old #2 claims a benefit of naming the pole separately ('lets partners match on it precisely instead of assuming everyone into [topic] wants the same thing from it'). The current text contains no discussion of naming, matching, or assuming - that claim was dropped entirely, no trace. Lean retire. Held rather than decided outright because the pole as a whole is a full rewrite and Jason rules the pole (Group J precedent: the whole pole's Stage 1 list stays untouched until he rules).

**Proposed new reasons** (fresh IDs continuing the pole's numbering):

- `R:t0406:cuckqueen#3`: "holders say being the cuckqueen puts compersion in her hands — her partner's pleasure with another woman becomes her own pleasure, and the jealousy that would poison an affair is transformed into erotic charge by her consent and her place in it"
  - Rationale: Proposed segmentation of the current text (semicolon split, one-per-clause). PROVISIONAL: IDs are proposed, not applied, pending Jason's ruling on the old IDs. If he rules retire-and-reissue, these become the new reasons; if he rules remap #1 onto the lead segment, the lead proposed ID becomes the remap target for #1.

- `R:t0406:cuckqueen#4`: "he comes back to her, and the watching (or knowing) makes her part of the sex rather than excluded from it."
  - Rationale: Proposed segmentation of the current text (semicolon split, one-per-clause). PROVISIONAL: IDs are proposed, not applied, pending Jason's ruling on the old IDs. If he rules retire-and-reissue, these become the new reasons; if he rules remap #1 onto the lead segment, the lead proposed ID becomes the remap target for #1.

**Coverage:** 2/2 current-text segments covered by a kept reason, remap target, or proposed new reason

---

## t0406|stag — Cuckqueen / stag / vixen (stag)

**Change type:** Enrichment/expansion - FULL REWRITE. Dec 3 text is a generic template (identical across the sibling poles, topic name swapped); current text is entirely new, role-specific prose. HELD FOR JASON (Group J pattern): remapping #1 would move weights from a taxonomy meta-claim onto specific experience claims, and positional correspondence is unclear. The proposed new reasons below are provisional segmentation of the current text, not applied.

**Dec 3 text:**

> holders say this pole names what actually draws them in cuckqueen / stag / vixen; naming this pole separately lets partners match on it precisely instead of assuming everyone into cuckqueen / stag / vixen wants the same thing from it.

**Current (frozen) text:**

> holders say being the stag puts being desired by two women at once in his hands — his partner's blessing turns what would be transgression into sanctioned freedom, and the charge is in being the center of attention: chosen by the vixen, watched or known about by his partner, with the sex itself and the being-wanted both heightened by the arrangement.

**Current statistic:** In a survey of 4,175 US adults (Lehmiller, 2018, Tell Me What You Want), 58% of men, 33% of women and 45% of non-binary people had fantasized about cuckolding; the figure measures the shared fantasy category, not each specific role.

**Decisions:**

- `R:t0406:stag#1` — **HELD-FOR-JASON**
  - Stage 1 text: "holders say this pole names what actually draws them in cuckqueen / stag / vixen"
  - Lean: **retire-and-reissue**.
  - Options: (a) Retire #1 and issue fresh IDs for the new text (lean); (b) Remap #1 onto the lead segment of the new text.
  - Rationale: Old #1 is a meta-claim about the pole ('this pole names what actually draws them'), not a claim about the role's appeal. The current text describes the appeal directly and specifically; it contains no statement about the pole naming anything. Remapping would move a user weight from a taxonomy claim onto an experience claim - materially different wording - and there is no clear positional correspondence (which of the new segments is 'the draw'?). The Dec 3 text is a generic template, identical across its sibling poles with only the topic name swapped; the current text is entirely new, role-specific prose. This is the Group J full-rewrite case: do not decide, hold for Jason.

- `R:t0406:stag#2` — **HELD-FOR-JASON**
  - Stage 1 text: "naming this pole separately lets partners match on it precisely instead of assuming everyone into cuckqueen / stag / vixen wants the same thing from it."
  - Lean: **retire**.
  - Options: (a) Retire #2 (lean); (b) Remap #2 onto the new text.
  - Rationale: Old #2 claims a benefit of naming the pole separately ('lets partners match on it precisely instead of assuming everyone into [topic] wants the same thing from it'). The current text contains no discussion of naming, matching, or assuming - that claim was dropped entirely, no trace. Lean retire. Held rather than decided outright because the pole as a whole is a full rewrite and Jason rules the pole (Group J precedent: the whole pole's Stage 1 list stays untouched until he rules).

**Proposed new reasons** (fresh IDs continuing the pole's numbering):

- `R:t0406:stag#3`: "holders say being the stag puts being desired by two women at once in his hands — his partner's blessing turns what would be transgression into sanctioned freedom, and the charge is in being the center of attention: chosen by the vixen, watched or known about by his partner, with the sex itself and the being-wanted both heightened by the arrangement."
  - Rationale: Proposed segmentation of the current text (semicolon split, one-per-clause). PROVISIONAL: IDs are proposed, not applied, pending Jason's ruling on the old IDs. If he rules retire-and-reissue, these become the new reasons; if he rules remap #1 onto the lead segment, the lead proposed ID becomes the remap target for #1.

**Coverage:** 1/1 current-text segments covered by a kept reason, remap target, or proposed new reason

---

## t0406|vixen — Cuckqueen / stag / vixen (vixen)

**Change type:** Enrichment/expansion - FULL REWRITE. Dec 3 text is a generic template (identical across the sibling poles, topic name swapped); current text is entirely new, role-specific prose. HELD FOR JASON (Group J pattern): remapping #1 would move weights from a taxonomy meta-claim onto specific experience claims, and positional correspondence is unclear. The proposed new reasons below are provisional segmentation of the current text, not applied.

**Dec 3 text:**

> holders say this pole names what actually draws them in cuckqueen / stag / vixen; naming this pole separately lets partners match on it precisely instead of assuming everyone into cuckqueen / stag / vixen wants the same thing from it.

**Current (frozen) text:**

> holders say being the vixen puts being wanted by both partners in their hands — a couple chooses her for her desirability and invites her into their sex life, and the charge is in being the object of their shared fantasy; she performs without the emotional labor of a relationship, and the watching partner's desire to see her with her husband makes her own desirability feel confirmed rather than assumed.

**Current statistic:** In a survey of 4,175 US adults (Lehmiller, 2018, Tell Me What You Want), 58% of men, 33% of women and 45% of non-binary people had fantasized about cuckolding; the figure measures the shared fantasy category, not each specific role.

**Decisions:**

- `R:t0406:vixen#1` — **HELD-FOR-JASON**
  - Stage 1 text: "holders say this pole names what actually draws them in cuckqueen / stag / vixen"
  - Lean: **retire-and-reissue**.
  - Options: (a) Retire #1 and issue fresh IDs for the new text (lean); (b) Remap #1 onto the lead segment of the new text.
  - Rationale: Old #1 is a meta-claim about the pole ('this pole names what actually draws them'), not a claim about the role's appeal. The current text describes the appeal directly and specifically; it contains no statement about the pole naming anything. Remapping would move a user weight from a taxonomy claim onto an experience claim - materially different wording - and there is no clear positional correspondence (which of the new segments is 'the draw'?). The Dec 3 text is a generic template, identical across its sibling poles with only the topic name swapped; the current text is entirely new, role-specific prose. This is the Group J full-rewrite case: do not decide, hold for Jason.

- `R:t0406:vixen#2` — **HELD-FOR-JASON**
  - Stage 1 text: "naming this pole separately lets partners match on it precisely instead of assuming everyone into cuckqueen / stag / vixen wants the same thing from it."
  - Lean: **retire**.
  - Options: (a) Retire #2 (lean); (b) Remap #2 onto the new text.
  - Rationale: Old #2 claims a benefit of naming the pole separately ('lets partners match on it precisely instead of assuming everyone into [topic] wants the same thing from it'). The current text contains no discussion of naming, matching, or assuming - that claim was dropped entirely, no trace. Lean retire. Held rather than decided outright because the pole as a whole is a full rewrite and Jason rules the pole (Group J precedent: the whole pole's Stage 1 list stays untouched until he rules).

**Proposed new reasons** (fresh IDs continuing the pole's numbering):

- `R:t0406:vixen#3`: "holders say being the vixen puts being wanted by both partners in their hands — a couple chooses her for her desirability and invites her into their sex life, and the charge is in being the object of their shared fantasy"
  - Rationale: Proposed segmentation of the current text (semicolon split, one-per-clause). PROVISIONAL: IDs are proposed, not applied, pending Jason's ruling on the old IDs. If he rules retire-and-reissue, these become the new reasons; if he rules remap #1 onto the lead segment, the lead proposed ID becomes the remap target for #1.

- `R:t0406:vixen#4`: "she performs without the emotional labor of a relationship, and the watching partner's desire to see her with her husband makes her own desirability feel confirmed rather than assumed."
  - Rationale: Proposed segmentation of the current text (semicolon split, one-per-clause). PROVISIONAL: IDs are proposed, not applied, pending Jason's ruling on the old IDs. If he rules retire-and-reissue, these become the new reasons; if he rules remap #1 onto the lead segment, the lead proposed ID becomes the remap target for #1.

**Coverage:** 2/2 current-text segments covered by a kept reason, remap target, or proposed new reason

---

## t0408|humiliation — Sensual / primal / humiliation (humiliation)

**Change type:** Enrichment/expansion - FULL REWRITE. Dec 3 text is a generic template (identical across the sibling poles, topic name swapped); current text is entirely new, role-specific prose. HELD FOR JASON (Group J pattern): remapping #1 would move weights from a taxonomy meta-claim onto specific experience claims, and positional correspondence is unclear. The proposed new reasons below are provisional segmentation of the current text, not applied.

**Dec 3 text:**

> holders say this pole names what actually draws them in sensual / primal / humiliation; naming this pole separately lets partners match on it precisely instead of assuming everyone into sensual / primal / humiliation wants the same thing from it.

**Current (frozen) text:**

> holders say humiliation puts the sting in their hands — being put down, called names, made small, with the words landing as arousal rather than hurt because the limits and the safe word are agreed in advance; the charge is in the degradation itself, in feeling lowered and exposed, and in trusting a partner to wield that power carefully rather than cruelly.

**Current statistic:** In a representative sample of 1,040 Quebec adults (Joyal & Carpentier, 2017, Journal of Sex Research 54(2):161-171), 23.8% said they would like to experience masochism; no survey measures humiliation specifically, so this is the nearest measured category.

**Decisions:**

- `R:t0408:humiliation#1` — **HELD-FOR-JASON**
  - Stage 1 text: "holders say this pole names what actually draws them in sensual / primal / humiliation"
  - Lean: **retire-and-reissue**.
  - Options: (a) Retire #1 and issue fresh IDs for the new text (lean); (b) Remap #1 onto the lead segment of the new text.
  - Rationale: Old #1 is a meta-claim about the pole ('this pole names what actually draws them'), not a claim about the role's appeal. The current text describes the appeal directly and specifically; it contains no statement about the pole naming anything. Remapping would move a user weight from a taxonomy claim onto an experience claim - materially different wording - and there is no clear positional correspondence (which of the new segments is 'the draw'?). The Dec 3 text is a generic template, identical across its sibling poles with only the topic name swapped; the current text is entirely new, role-specific prose. This is the Group J full-rewrite case: do not decide, hold for Jason.

- `R:t0408:humiliation#2` — **HELD-FOR-JASON**
  - Stage 1 text: "naming this pole separately lets partners match on it precisely instead of assuming everyone into sensual / primal / humiliation wants the same thing from it."
  - Lean: **retire**.
  - Options: (a) Retire #2 (lean); (b) Remap #2 onto the new text.
  - Rationale: Old #2 claims a benefit of naming the pole separately ('lets partners match on it precisely instead of assuming everyone into [topic] wants the same thing from it'). The current text contains no discussion of naming, matching, or assuming - that claim was dropped entirely, no trace. Lean retire. Held rather than decided outright because the pole as a whole is a full rewrite and Jason rules the pole (Group J precedent: the whole pole's Stage 1 list stays untouched until he rules).

**Proposed new reasons** (fresh IDs continuing the pole's numbering):

- `R:t0408:humiliation#3`: "holders say humiliation puts the sting in their hands — being put down, called names, made small, with the words landing as arousal rather than hurt because the limits and the safe word are agreed in advance"
  - Rationale: Proposed segmentation of the current text (semicolon split, one-per-clause). PROVISIONAL: IDs are proposed, not applied, pending Jason's ruling on the old IDs. If he rules retire-and-reissue, these become the new reasons; if he rules remap #1 onto the lead segment, the lead proposed ID becomes the remap target for #1.

- `R:t0408:humiliation#4`: "the charge is in the degradation itself, in feeling lowered and exposed, and in trusting a partner to wield that power carefully rather than cruelly."
  - Rationale: Proposed segmentation of the current text (semicolon split, one-per-clause). PROVISIONAL: IDs are proposed, not applied, pending Jason's ruling on the old IDs. If he rules retire-and-reissue, these become the new reasons; if he rules remap #1 onto the lead segment, the lead proposed ID becomes the remap target for #1.

**Coverage:** 2/2 current-text segments covered by a kept reason, remap target, or proposed new reason

---

## t0408|primal — Sensual / primal / humiliation (primal)

**Change type:** Enrichment/expansion - FULL REWRITE. Dec 3 text is a generic template (identical across the sibling poles, topic name swapped); current text is entirely new, role-specific prose. HELD FOR JASON (Group J pattern): remapping #1 would move weights from a taxonomy meta-claim onto specific experience claims, and positional correspondence is unclear. The proposed new reasons below are provisional segmentation of the current text, not applied.

**Dec 3 text:**

> holders say this pole names what actually draws them in sensual / primal / humiliation; naming this pole separately lets partners match on it precisely instead of assuming everyone into sensual / primal / humiliation wants the same thing from it.

**Current (frozen) text:**

> holders say primal puts the animal in sex in their hands — dropping the script and letting instinct drive: growling, biting, urgency, the body taking over from the mind; the charge is in the unpolished version, sex that feels raw and unperformed rather than choreographed, where the loss of control is the point rather than a failure of it.

**Current statistic:** No reliable statistic found.

**Decisions:**

- `R:t0408:primal#1` — **HELD-FOR-JASON**
  - Stage 1 text: "holders say this pole names what actually draws them in sensual / primal / humiliation"
  - Lean: **retire-and-reissue**.
  - Options: (a) Retire #1 and issue fresh IDs for the new text (lean); (b) Remap #1 onto the lead segment of the new text.
  - Rationale: Old #1 is a meta-claim about the pole ('this pole names what actually draws them'), not a claim about the role's appeal. The current text describes the appeal directly and specifically; it contains no statement about the pole naming anything. Remapping would move a user weight from a taxonomy claim onto an experience claim - materially different wording - and there is no clear positional correspondence (which of the new segments is 'the draw'?). The Dec 3 text is a generic template, identical across its sibling poles with only the topic name swapped; the current text is entirely new, role-specific prose. This is the Group J full-rewrite case: do not decide, hold for Jason.

- `R:t0408:primal#2` — **HELD-FOR-JASON**
  - Stage 1 text: "naming this pole separately lets partners match on it precisely instead of assuming everyone into sensual / primal / humiliation wants the same thing from it."
  - Lean: **retire**.
  - Options: (a) Retire #2 (lean); (b) Remap #2 onto the new text.
  - Rationale: Old #2 claims a benefit of naming the pole separately ('lets partners match on it precisely instead of assuming everyone into [topic] wants the same thing from it'). The current text contains no discussion of naming, matching, or assuming - that claim was dropped entirely, no trace. Lean retire. Held rather than decided outright because the pole as a whole is a full rewrite and Jason rules the pole (Group J precedent: the whole pole's Stage 1 list stays untouched until he rules).

**Proposed new reasons** (fresh IDs continuing the pole's numbering):

- `R:t0408:primal#3`: "holders say primal puts the animal in sex in their hands — dropping the script and letting instinct drive: growling, biting, urgency, the body taking over from the mind"
  - Rationale: Proposed segmentation of the current text (semicolon split, one-per-clause). PROVISIONAL: IDs are proposed, not applied, pending Jason's ruling on the old IDs. If he rules retire-and-reissue, these become the new reasons; if he rules remap #1 onto the lead segment, the lead proposed ID becomes the remap target for #1.

- `R:t0408:primal#4`: "the charge is in the unpolished version, sex that feels raw and unperformed rather than choreographed, where the loss of control is the point rather than a failure of it."
  - Rationale: Proposed segmentation of the current text (semicolon split, one-per-clause). PROVISIONAL: IDs are proposed, not applied, pending Jason's ruling on the old IDs. If he rules retire-and-reissue, these become the new reasons; if he rules remap #1 onto the lead segment, the lead proposed ID becomes the remap target for #1.

**Coverage:** 2/2 current-text segments covered by a kept reason, remap target, or proposed new reason

---

## t0408|sensual — Sensual / primal / humiliation (sensual)

**Change type:** Enrichment/expansion - FULL REWRITE. Dec 3 text is a generic template (identical across the sibling poles, topic name swapped); current text is entirely new, role-specific prose. HELD FOR JASON (Group J pattern): remapping #1 would move weights from a taxonomy meta-claim onto specific experience claims, and positional correspondence is unclear. The proposed new reasons below are provisional segmentation of the current text, not applied.

**Dec 3 text:**

> holders say this pole names what actually draws them in sensual / primal / humiliation; naming this pole separately lets partners match on it precisely instead of assuming everyone into sensual / primal / humiliation wants the same thing from it.

**Current (frozen) text:**

> holders say sensual puts the senses themselves in their hands — slowness, touch, scent, unhurried attention, where the pace is the pleasure and nothing needs to escalate; the charge is in lingering, in sex that savours each sensation rather than racing toward a finish, and in a partner who treats attention as the act rather than the prelude.

**Current statistic:** No reliable statistic found.

**Decisions:**

- `R:t0408:sensual#1` — **HELD-FOR-JASON**
  - Stage 1 text: "holders say this pole names what actually draws them in sensual / primal / humiliation"
  - Lean: **retire-and-reissue**.
  - Options: (a) Retire #1 and issue fresh IDs for the new text (lean); (b) Remap #1 onto the lead segment of the new text.
  - Rationale: Old #1 is a meta-claim about the pole ('this pole names what actually draws them'), not a claim about the role's appeal. The current text describes the appeal directly and specifically; it contains no statement about the pole naming anything. Remapping would move a user weight from a taxonomy claim onto an experience claim - materially different wording - and there is no clear positional correspondence (which of the new segments is 'the draw'?). The Dec 3 text is a generic template, identical across its sibling poles with only the topic name swapped; the current text is entirely new, role-specific prose. This is the Group J full-rewrite case: do not decide, hold for Jason.

- `R:t0408:sensual#2` — **HELD-FOR-JASON**
  - Stage 1 text: "naming this pole separately lets partners match on it precisely instead of assuming everyone into sensual / primal / humiliation wants the same thing from it."
  - Lean: **retire**.
  - Options: (a) Retire #2 (lean); (b) Remap #2 onto the new text.
  - Rationale: Old #2 claims a benefit of naming the pole separately ('lets partners match on it precisely instead of assuming everyone into [topic] wants the same thing from it'). The current text contains no discussion of naming, matching, or assuming - that claim was dropped entirely, no trace. Lean retire. Held rather than decided outright because the pole as a whole is a full rewrite and Jason rules the pole (Group J precedent: the whole pole's Stage 1 list stays untouched until he rules).

**Proposed new reasons** (fresh IDs continuing the pole's numbering):

- `R:t0408:sensual#3`: "holders say sensual puts the senses themselves in their hands — slowness, touch, scent, unhurried attention, where the pace is the pleasure and nothing needs to escalate"
  - Rationale: Proposed segmentation of the current text (semicolon split, one-per-clause). PROVISIONAL: IDs are proposed, not applied, pending Jason's ruling on the old IDs. If he rules retire-and-reissue, these become the new reasons; if he rules remap #1 onto the lead segment, the lead proposed ID becomes the remap target for #1.

- `R:t0408:sensual#4`: "the charge is in lingering, in sex that savours each sensation rather than racing toward a finish, and in a partner who treats attention as the act rather than the prelude."
  - Rationale: Proposed segmentation of the current text (semicolon split, one-per-clause). PROVISIONAL: IDs are proposed, not applied, pending Jason's ruling on the old IDs. If he rules retire-and-reissue, these become the new reasons; if he rules remap #1 onto the lead segment, the lead proposed ID becomes the remap target for #1.

**Coverage:** 2/2 current-text segments covered by a kept reason, remap target, or proposed new reason

---

## t0431|self — Spontaneous sex (self)

**Change type:** Enrichment/expansion - full rewrite of a generic template into specific content. DECIDABLE (not held): #1's old substance is gone (retire, no trace), and #2 is retired (corrected after Chatterine's semantic review, 2026-12-06 — the old generic irreplaceability claim has no faithful counterpart in the new specific motivation; see the #2 decision below).

**Dec 3 text:**

> holders say spontaneous sex concentrates exactly what they seek — care, closeness and coming down after play — in a form specific enough to negotiate, request or rule out; it earns its place in their repertoire because nothing adjacent substitutes for it: the appeal is this practice itself, not a milder or neighbouring version of it.

**Current (frozen) text:**

> holders say spontaneous sex puts the spark in the suddenness itself — desire that arrives unplanned, in the moment, with no build-up or arrangement beforehand; the reward they name is being wanted right now, without a plan: a partner's desire catching them off guard, and their own desire answering in kind, makes the encounter feel alive in a way nothing scheduled can match.

**Current statistic:** In Kovacevic et al. (2024), Journal of Sex Research, 73% of participants reported that their last sexual encounter was spontaneous (16% planned, 11% unsure or neither).

**Decisions:**

- `R:t0431:self#1` — **RETIRE**
  - Stage 1 text: "holders say spontaneous sex concentrates exactly what they seek — care, closeness and coming down after play — in a form specific enough to negotiate, request or rule out"
  - Tombstone `R:t0431:self#1`; no new ID for it.
  - Rationale: The old substance - 'care, closeness and coming down after play' in a form 'specific enough to negotiate, request or rule out' - has no trace in the current text. The current lead names a different draw entirely (the spark in suddenness; desire arriving unplanned). This is not a rewording of the old claim; the old claim was replaced. Tombstone #1.

- `R:t0431:self#2` — **RETIRE** (corrected after Chatterine's semantic review, 2026-12-06)
  - Stage 1 text: "it earns its place in their repertoire because nothing adjacent substitutes for it: the appeal is this practice itself, not a milder or neighbouring version of it."
  - Tombstone `R:t0431:self#2`; no weight transfer. The new post-semicolon segment is issued as fresh ID `R:t0431:self#4` (see proposed new reasons).
  - Rationale: The old #2 is a generic irreplaceability claim — the appeal is this practice itself, nothing adjacent substitutes. The new post-semicolon segment is a specific motivation (the reward of being wanted right now, without a plan) that ends with a comparative clause ("nothing scheduled can match"). A remap would transfer endorsement from a generic claim about the practice to a specific motivation; the two are not the same claim. Retire-and-reissue is the honest call (Chatterine's finding (3), conceded). The #4 reason is unchanged as text; only its lineage changes (fresh, not a remap target).

**Proposed new reasons** (fresh IDs continuing the pole's numbering):

- `R:t0431:self#3`: "holders say spontaneous sex puts the spark in the suddenness itself — desire that arrives unplanned, in the moment, with no build-up or arrangement beforehand"
  - Rationale: Entirely new material: the current lead clause (the spark in suddenness; desire arriving unplanned, in the moment, with no build-up) has no Stage 1 counterpart. Fresh ID continuing the numbering.

- `R:t0431:self#4`: "the reward they name is being wanted right now, without a plan: a partner's desire catching them off guard, and their own desire answering in kind, makes the encounter feel alive in a way nothing scheduled can match."
  - Rationale: Fresh reason for the post-semicolon segment (the specific motivation of being wanted right now). Issued fresh, not as a remap target for #2 (corrected after Chatterine's semantic review — see the #2 decision above).

**Coverage:** 2/2 current-text segments covered by proposed new reasons

---

## t0432|self — Planned & scheduled sex (self)

**Change type:** Enrichment/expansion - full rewrite of a generic template into specific content. DECIDABLE (not held): #1's old substance is gone (retire, no trace), and #2 is retired (corrected after Chatterine's semantic review, 2026-12-06 — the old generic irreplaceability claim has no faithful counterpart in the new specific motivation; see the #2 decision below).

**Dec 3 text:**

> holders say planned & scheduled sex concentrates exactly what they seek — care, closeness and coming down after play — in a form specific enough to negotiate, request or rule out; it earns its place in their repertoire because nothing adjacent substitutes for it: the appeal is this practice itself, not a milder or neighbouring version of it.

**Current (frozen) text:**

> holders say planned & scheduled sex puts the charge in the anticipation itself — knowing it is coming, looking forward to it all day, and clearing time so nothing gets in the way; the reward they name is the deliberate choosing: putting sex on the calendar says it matters enough to protect, and the build-up makes the encounter itself richer than anything left to chance.

**Current statistic:** In Kovacevic et al. (2024), Journal of Sex Research, 16% of participants reported that their last sexual encounter was planned (73% spontaneous, 11% unsure or neither).

**Decisions:**

- `R:t0432:self#1` — **RETIRE**
  - Stage 1 text: "holders say planned & scheduled sex concentrates exactly what they seek — care, closeness and coming down after play — in a form specific enough to negotiate, request or rule out"
  - Tombstone `R:t0432:self#1`; no new ID for it.
  - Rationale: The old substance - 'care, closeness and coming down after play' in a form 'specific enough to negotiate, request or rule out' - has no trace in the current text. The current lead names a different draw entirely (the charge in anticipation; knowing it is coming, looking forward to it all day). This is not a rewording of the old claim; the old claim was replaced. Tombstone #1.

- `R:t0432:self#2` — **RETIRE** (corrected after Chatterine's semantic review, 2026-12-06)
  - Stage 1 text: "it earns its place in their repertoire because nothing adjacent substitutes for it: the appeal is this practice itself, not a milder or neighbouring version of it."
  - Tombstone `R:t0432:self#2`; no weight transfer. The new post-semicolon segment is issued as fresh ID `R:t0432:self#4` (see proposed new reasons).
  - Rationale: The old #2 is a generic irreplaceability claim — the appeal is this practice itself, nothing adjacent substitutes. The new post-semicolon segment is a specific motivation (the reward of the deliberate choosing: putting sex on the calendar says it matters enough to protect) that ends with a comparative clause ("richer than anything left to chance"). A remap would transfer endorsement from a generic claim about the practice to a specific motivation; the two are not the same claim. Retire-and-reissue is the honest call (Chatterine's finding (3), conceded). The #4 reason is unchanged as text; only its lineage changes (fresh, not a remap target).

**Proposed new reasons** (fresh IDs continuing the pole's numbering):

- `R:t0432:self#3`: "holders say planned & scheduled sex puts the charge in the anticipation itself — knowing it is coming, looking forward to it all day, and clearing time so nothing gets in the way"
  - Rationale: Entirely new material: the current lead clause (the charge in anticipation; knowing it is coming, looking forward to it all day, clearing time) has no Stage 1 counterpart. Fresh ID continuing the numbering.

- `R:t0432:self#4`: "the reward they name is the deliberate choosing: putting sex on the calendar says it matters enough to protect, and the build-up makes the encounter itself richer than anything left to chance."
  - Rationale: Fresh reason for the post-semicolon segment (the specific motivation of the deliberate choosing). Issued fresh, not as a remap target for #2 (corrected after Chatterine's semantic review — see the #2 decision above).

**Coverage:** 2/2 current-text segments covered by proposed new reasons

---

## Timing table (America/Chicago, 2026-12-06)

| Step | Time (CST) | Elapsed |
|---|---|---|
| Task received; read work file (21 poles) + Clawdia method report | ~17:27 | — |
| Mechanical check: verbatim survival, segment counts, first-diff positions | ~17:28 | ~1 min |
| Decisions drafted (10 receive remap/keep; t0431/t0432 retire/remap; 9 held) | ~17:28 | ~1 min |
| Generator script + JSON written; counts + coverage verified (21/21) | ~17:28 | ~1 min |
| Markdown draft written + cross-verified against JSON | ~17:28 | ~1 min |
| **Total** | | **~2 min by the clock** |


---

## Files changed (Stage 1 branches)

- `app/data/skins/sexcapades.json` + hosted + qa copies (FlexCapades) and root `sexcapades.json` (capades-skins): the 12 decided poles' reasonLists replaced with the reconciled lists. All four copies byte-identical (MD5 e1bfc070a3c7a8c528c4dbd4f817b3d5).
- `docs/collaboration/RESEARCH/2026-12-06-clawdia-reasonlist-reconciliation-record.json`: the 12 decided poles moved from `pending.sexcapades` to `poles`/`added`; `tombstoned` (14 IDs) and `sex_adjudication` provenance added. Pending Sex now 9 (the held poles).
- `packaging-scripts/taxonomy-integration.py` + `tests/taxonomy-integration.test.cjs`: tooling/test updates above.
- This file: the adjudication record.

## Still open

- Jason: ruled the 9 held poles (retire-and-reissue, Chatterine concurring). Done — applied the same day. Sex pending count is 0.
- YoBiche: Group G Polis adjudications; independent verification of the reconciled heads before any merge.
- Chatterine: creative review of the resulting reasons (per the parallel dispatch).
- Stage 1 merge stays stood down until verification + her approval + Jason's Group J ruling (6 Polis poles) + the 9 Sex held poles are all in. No deploy.
