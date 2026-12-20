# Functional Specification — Academic Review of Whole-Cloth Skins

> **Status:** AGREED — the owner ruled on the §11 open questions (2026-11-30); see §11 for the rulings. Written by YoBiche at the owner's request: "create a Flex functional
> specification for the 'academic' review whole-cloth of skins — assuming that even
> makes much sense to do."
> **Companions:** `FRESH-AI-WHOLE-CLOTH-SKIN-GUIDE.md` (how a fresh AI builds a
> whole-cloth skin) and `RESEARCH-CHECK-CREATE-GUIDE.md` (how research is checked or
> created against the six-section structure). Both live in the main repo and the skins
> repo. This spec builds on them; it does not replace them.
> **Lives in:** both repos, alongside the two guides.

---

## 0. Does this make sense? — the "academic" question, answered first

**Short answer: yes — but only if "academic" means rigorous and evidence-based, with
a written record. It does not mean journal peer-review standard, and this spec must
not be read as imposing one.**

The project aims at the armchair philosopher, not the serious academic (owner,
2026-11-27: "disciplinary taxonomy seems to target the serious academic rather than
the armchair philosopher this is more aimed at"). A review that demanded
peer-reviewed citations for every claim, or a literature review per topic, would be
the wrong bar for most skins — Sex is grounded in community practice (FetLife
counts, lived experience), Dance in floor practice, Quest in play culture. Those are
real groundings, but they are not academic literatures, and a review that pretended
otherwise would either fail every skin or force the skins to fake a scholarly
apparatus they do not have.

What "academic" means in this spec, and what the review actually enforces:

- **Explicit criteria, applied the same way every time.** Not a vibe check. The
  reviewer works through §4 and records pass / fail / partial with evidence for
  each item.
- **Evidence, not assertion.** Every finding cites the skin, the research, or a
  source — a topic name, a pole key, a line reference, a number and where it came
  from. A bare verdict without evidence is not a finding.
- **An independent reviewer.** Someone who did not create the skin reviews it. (The
  clean-room rule binds the creator, not the reviewer — see §3.)
- **A written record.** The review is a document (§6), filed with the skin, so the
  decision can be audited later.
- **A decision with reasons.** Accept, revise, or reject — with the reasons stated
  (§7). The owner decides; the reviewer recommends.

What "academic" does **not** mean here:

- It does not mean the skin must meet a scholarly publication bar.
- It does not mean every reason needs a peer-reviewed citation. A reason is
  grounded if it is stated in its holders' terms and tied to a real source,
  tradition, text, or observed practice — and a statistic is grounded if it is a
  real number from a named source, or explicitly absent (`No reliable statistic
  found.`).
- It does not mean the review replaces the owner's judgment. The approval gate is
  the owner (see §7). The review informs his ruling; it does not make it.

**Why this is worth having, rather than leaving review ad hoc.** A whole-cloth skin
is the highest-risk content in the project: it is created fresh by an AI with no
source data to compare against, so hallucination, thin research, incoherence, and
bias are real risks. The project already reviews in pieces — the research check
(research guide §2), the review gate (YoBiche reviews skin changes before they go
live), the gap-analysis re-run, the independent eye (ChatGPT, Gemini). This spec
turns those pieces into one repeatable gate for a whole-cloth skin: the same checks,
the same record, every time, by an independent reviewer, before the skin goes live.
Without it, each whole-cloth skin gets whatever review the moment happens to
produce; with it, each one gets the same bar, and the bar is written down.

**What this spec does not do.** It does not review clean-room merges of existing
skins (a different process — there the source data exists to compare against). It
does not review skin edits or updates (the review gate covers those). It does not
review the app or the engine. It reviews one thing: a whole-cloth skin package,
before it goes live.

---

## 1. Purpose and scope

### 1.1 Purpose

To give every whole-cloth skin the same rigorous, evidence-based review before it
goes live — checking that the taxonomy is coherent, the domain is covered, the
research is grounded, the ratings follow the contract, the skin is Scribe-usable,
and the skin is original — and to record that review in a document the owner can
rule on.

### 1.2 Scope — what is reviewed

One **whole-cloth skin package**, consisting of (§2):

- the proposal (`<skin>-proposal.md`),
- the skin JSON (`<prefix>capades.json`),
- the research document (`<prefix>-research.md`),
- the emblems (`images/emblems/<sample-id>.svg`, one per sample/archetype),
- the provenance (who created it, and the clean-room declaration).

### 1.3 Scope — what is not reviewed

- **Clean-room merges** of existing skins. There the source data exists; the review
  is a comparison against the source, not a whole-cloth review.
- **Skin edits and updates** to a live skin. Those go through the review gate
  (YoBiche reviews proposed skin changes before they go live).
- **The app, the engine, or the Scribe/Setter code.** This review is about the
  skin's content, not the machinery that serves it.
- **The domain itself.** The review does not judge whether the domain is worth
  mapping. That is the owner's decision, made when the skin is proposed.

### 1.4 When it runs

After a fresh AI delivers a whole-cloth skin package, and **before** the skin is
integrated into the app or goes live. A skin that has not passed this review does
not go live. (A skin that fails may be revised and re-reviewed — see §7.)

---

## 2. Inputs — the package under review

The reviewer is given the whole package. If any piece is missing, the review stops
at §5 step 1 and the verdict is **revise** (incomplete package) — do not review a
partial package as if it were whole.

| Piece | File | What it is |
|---|---|---|
| Proposal | `<skin>-proposal.md` | The one-liner, meter proposal, prefixes, category/sample lists, stance-or-action call (per the Eros whole-cloth guidance). The owner's approval of the proposal is what authorized the skin to be built. |
| Skin JSON | `<prefix>capades.json` | The skin file (whole-cloth guide §2). |
| Research | `<prefix>-research.md` | The full research (whole-cloth guide §3; research guide §1). |
| Emblems | `images/emblems/<sample-id>.svg` | One per sample and archetype (whole-cloth guide §2.4). |
| Provenance | (a short statement, in the proposal or alongside) | Who created the skin (which AI, which session), and the clean-room declaration: that the creator did not open, read, or copy from any existing skin file or research document (whole-cloth guide §0). |

**Filenames.** `<prefix>` is lowercase and matches the skin id (e.g. `polis`,
`chem`). Keep filenames exactly as shown — no dates, no version suffixes in the
filename.

---

## 3. The reviewer

### 3.1 Who reviews

An **independent reviewer**: an AI (or a person) who did **not** create the skin.
The default reviewer is Clawdia (owner-ruled 2026-11-30 — she has the tokens);
another collaborator acts as the independent eye (the ChatGPT / Gemini pattern)
when Clawdia created the skin or when a second eye is wanted. The reviewer should be a different agent than the
creator, so the review is genuinely independent and not the creator checking its
own work.

### 3.2 Independence — and the clean-room asymmetry

The clean-room rule binds the **creator**, not the reviewer. The creator must not
look at any existing skin (whole-cloth guide §0). The reviewer **must** look at the
existing skins — that is how the overlap check (§4.6) is done. A reviewer who
refused to look at the existing skins could not tell whether the new skin duplicates
one. Do not confuse the two roles.

### 3.3 What the reviewer uses

- This spec (the criteria in §4 and the procedure in §5).
- The whole-cloth guide (the creation standard — what the skin was supposed to
  meet).
- The research guide (the research standard, and its §2 check, which the review
  includes by reference — see §4.3).
- The existing skins (for the overlap check, §4.6) and the existing research
  documents (to check that the new research does not copy them).
- The rating contract (whole-cloth guide §4; §4.4 below).

### 3.4 What the reviewer does not do

- The reviewer does **not** rewrite the skin or the research. The reviewer reports;
  the creator (or another AI) repairs. (Same rule as the research check: report, do
  not repair — unless explicitly asked to do both.)
- The reviewer does **not** decide. The reviewer recommends a verdict (§6); the
  owner decides (§7).

---

## 4. The review criteria (the checks)

Work through the areas in order. For each item, record **pass**, **fail**, or
**partial**, with the evidence (a topic name, a pole key, a quote, a line
reference, a number and its source). Do not give a bare verdict without evidence.
A single invented statistic is a **fail** of the research grounding (§4.3), not a
minor note — same rule as the research check.

### 4.1 Taxonomy coherence — does the map cut the domain cleanly?

- [ ] **Categories are the right cut.** The categories partition the domain without
  large overlaps and without a catch-all that holds half the skin. Flag any two
  categories whose topics could be swapped without loss, and any category that is
  really two categories.
- [ ] **Topics are distinct.** No two topics cover the same ground (same question
  asked twice in different words). Flag near-duplicates by name.
- [ ] **Every topic earns its place.** Each topic captures something no other topic
  captures (the research §2 rationale must say what — if the rationale cannot say
  it, the topic is suspect).
- [ ] **Poles are genuine positions.** Each pole is a position real holders actually
  hold — not a straw man, not a caricature, not a pole invented to fill a
  triangle. Flag any pole whose reasons (§4.3) cannot be stated in its holders'
  terms.
- [ ] **Pole count matches the widget.** 2 poles → slider, 3 poles → triangle,
  4 poles → switchbox, 5–10 same-kind poles → radar (whole-cloth guide §2.3,
  §7.1). Flag any mismatch, any count forced into 2–4, and any poles padded
  to fill a widget.
- [ ] **One question, one kind; no self-declared identity; no conglomerate
  double-counting.** Run the appropriateness/conglomeration pre-flight
  (whole-cloth guide §7.1; research guide §2.8, added 2026-12-17 from the
  appropriateness scans and conglomeration audit): mixed-kind poles,
  rated archetype/identity-label topics, umbrella topics double-counting
  finer topics, meta/combo poles, forced axes, missing middles, and
  unnamed expression loss are review findings, flagged by topic name.
  Later additions are audited harder than the core spine.
- [ ] **Questions are answerable.** Each topic's `question` is one plain question a
  rater can answer. Flag any question that is really two questions, or that no
  rater could answer from their own position.
- [ ] **Names are distinct and plain.** Topic, category, and subcategory names are
  distinct within the skin and in plain English. Flag any name that collides with
  another, or that needs jargon to understand.

### 4.2 Coverage — is the domain covered, and are the gaps named?

- [ ] **The major positions are present.** The skin's topics cover the domain's
  major live positions — not every fringe, but the positions a person in the
  domain would expect to find. Compare against the domain as the reviewer knows
  it (and against the research §5 gap analysis — if the research names a gap, the
  review checks whether it is a real gap or an evasion).
- [ ] **No wing is thin.** No category is a single topic where the domain plainly
  has more to say. Flag any thin category by name.
- [ ] **Archetypes span the domain.** Eight archetypes, counter-wing included (whole-cloth guide
  §2.4), and together they span the domain's positions — not clustered in one
  wing. Flag any wing with no archetype embodying it.
- [ ] **Gaps are named, not hidden.** The research §5 names the positions with no
  archetype, the thin topics, and what was deliberately left out (and why). If §5
  says "no gaps" and the reviewer finds one, that is a **fail** of §4.2 — the gap
  analysis is wrong, not merely incomplete.
- [ ] **Topic count is in the workable band.** Roughly 40–110 topics (whole-cloth
  guide §2.2). Fewer than 30 is thin; more than 130 is unwieldy. Flag outside the
  band and say why it matters for this skin (not just the number).

### 4.3 Research grounding — is the backing real? (includes the research check)

This area **includes** the research check (research guide §2) by reference — run
that check in full and attach its report, or summarize its verdict per section
here. Do not redo it from scratch, and do not skip it. In addition, the review
checks the research **against the skin** (which the research check alone does not
do):

- [ ] **The research check passes.** Research guide §2 (structure, coverage,
  reasons and statistics, archetypes, sources, sizing). An invented statistic is a
  **fail** of the whole document. Record the research check's verdict here.
- [ ] **Every topic's `source` points at real research.** Each topic's `source`
  field names a section of the research document, and that section actually backs
  the topic. Flag any `source` that points nowhere, or at a section about
  something else.
- [ ] **Reasons are steelmanned.** Every pole's reasons are written as its holders
  would write them. Flag any reason that is a straw man, a dismissal, or a
  caricature — by pole, with the quote.
- [ ] **Statistics are real and sourced, or explicitly absent.** Every number has a
  source (name + year). Poles with no reliable statistic say so explicitly. Flag
  any number with no source, any source with no number, and any number the
  reviewer cannot trace. An invented number is a **fail**.
- [ ] **"What would move a holder" is present and honest.** Every pole has one
  sentence on what could move a holder. Flag any pole missing it, and any
  sentence that is really "nothing could move them" dressed up — that is a
  failure to understand the position, not a finding about it.
- [ ] **The research matches the skin's stance.** The research §1 states the
  skin's stance in one sentence, and the topic rationales and reasons follow it.
  Flag any research that imports another skin's stance or framings (the
  clean-room rule applies to the creator's research too — the reviewer checks for
  leaked framings by comparing against existing research documents).

### 4.4 Rating integrity — does the rating contract hold?

This area is **mechanical**: the reviewer verifies the numbers, not just reads
them. Compute, do not eyeball. (The contract is whole-cloth guide §4.)

- [ ] **Every archetype and every sample is rated on every topic.** No unrated
  topics for an archetype/sample. Count the ratings per profile and compare
  against the topic count. Flag any profile with a missing topic, by name.
- [ ] **`count` = len(ratings).** Each profile's `count` equals the number of
  topics it rates. Flag any mismatch, by profile.
- [ ] **Receptivity is derived, not rated.** Verify receptivity = round-half-even
  (openness × advocacy), computed with **exact fractions**, never float. Spot-check
  at least five receptivity values by recomputing them from the advocacy and
  openness; flag any that do not match the exact-fraction result. (Float
  multiplication breaks round-half-even — e.g. 0.35 × 90 = 31.499999999999996 in
  binary, so float `round()` gives 31 where the exact 31.5 rounds to 32.)
- [ ] **Intensity is the signed largest-|value| pole.** Verify intensity equals
  the strongest pole, carrying its sign, for advocacy and for receptivity.
  Flag any intensity that is not the signed largest pole.
- [ ] **Direction is never contracted.** No rating's sign has been flipped,
  folded, or normalized. Negative stays negative. Flag any rating whose sign
  contradicts the profile's stated position on that topic.
- [ ] **Coherence over sympathy.** The ratings say what the profile actually
  holds, even where it is unpopular. Flag any archetype whose ratings have been
  softened toward agreeableness — where the research (§4.3) says the position
  is strong but the rating is mild, or vice versa. (This is a judgment call;
  record the evidence — the research passage and the rating — so the owner can
  see it.)
- [ ] **The rating shape is consistent within the skin.** Stance skins use the
  advocacy/receptivity shape; activity skins use the single shape. Do not mix
  the two shapes inside one skin. Flag any topic rated in the wrong shape.

### 4.5 Scribe-usability — can the Scribe use this skin?

- [ ] **The research is liftable.** §3 reasons are a short list per pole and
  statistics are number + source — so the Scribe can lift them directly (research
  guide §3.3). Flag any §3 written as flowing prose the Scribe cannot lift.
- [ ] **The Scribe template matches the genre.** Stance/belief skins get
  `genre: "discussion"`; activity/embodied skins get `genre: "story"`. Flag any
  mismatch between the template and the domain.
- [ ] **The Scribe template asks for indaba, not debate.** Its rules must ask
  for: principles/rationale/trade-offs in depth; attribution of every position
  to its holder with conviction; the reasons and statistics backing each
  position; the meeting points and the gaps; and the open question. It must **not**
  ask for a debate, a dialectic, or a winner. Flag any rule that does.
- [ ] **The Scene Setter template fits the skin.** Its opening says what a scene
  is for this skin. Flag any opening copied from another skin's template (the
  reviewer can compare — the creator could not).
- [ ] **Receptivity is present in words.** The research §4 says, per archetype,
  what it is receptive to and what it is closed to, with whys — so the Scribe
  can order topics by receptivity. Flag any archetype that only lists positions.

### 4.6 Originality and overlap — is this skin its own?

(The creator could not check this — the clean-room rule forbade looking. The
reviewer **must** check it. This is the area only the reviewer can do.)

- [ ] **The skin does not duplicate an existing skin.** Compare the domain,
  categories, and topics against the existing skins. Flag any existing skin that
  covers the same domain, and any topic that already exists (by name or by
  substance) in another skin.
- [ ] **Topics are original, not transplanted.** Flag any topic whose wording,
  poles, or framing is lifted from an existing skin's topic — even if the name
  differs. (Same-topic-different-words is still a transplant.)
- [ ] **Archetypes are original.** Flag any archetype that is really an existing
  skin's archetype under a new name.
- [ ] **The meter word fits the domain.** It need not be unique (reuse is fine),
  but it must name what this skin measures. Flag any meter word that does not
  fit, or that was plainly chosen to be different rather than to fit.
- [ ] **The research does not copy existing research.** Compare the research
  document against existing research documents. Flag any passage, framing, or
  reasons-list lifted from another skin's research.

### 4.7 Proposal coherence — does the delivered skin match the proposal?

- [ ] **The one-liner holds.** The proposal's one-liner describes the skin that
  was actually delivered. Flag any drift (the skin built is not the skin
  proposed).
- [ ] **The meter matches.** The delivered meter word is the proposed one (or the
  change is recorded with a reason).
- [ ] **The categories and samples match.** The delivered categories and
  archetypes/samples are the proposed ones, or the changes are recorded with
  reasons. Flag any proposed category or archetype that vanished without a
  reason, and any delivered one that was never proposed.
- [ ] **The stance-or-action call matches.** The proposal called the skin stance
  or action; the delivered Scribe template matches that call.

---

## 5. The review procedure (steps, in order)

Do the steps in order. Do not skip ahead to a verdict. If a step fails
catastrophically (an invented statistic, a missing package piece), record it and
keep going — the owner needs the full picture, not just the first failure — unless
the package is incomplete (§5 step 1), in which case stop and return it.

1. **Confirm the package is complete.** All five pieces from §2 are present; the
   JSON parses as valid JSON; the filenames are exact. If anything is missing,
   stop: verdict is **revise** (incomplete package), and the review record lists
   what is missing. Do not review a partial package as if it were whole.
2. **Run the research check.** Research guide §2, in full, against the research
   document. Produce its report (§2.7 of that guide). This is §4.3's first item.
   Do not rewrite the research.
3. **Run the taxonomy and coverage check.** §4.1 and §4.2, against the skin JSON
   and the research §2/§5. Record pass/fail/partial with evidence (topic names,
   pole keys).
4. **Run the rating-integrity check.** §4.4. Compute the derived values
   (receptivity with exact fractions, intensity as signed largest pole, count =
   len). Do not eyeball the numbers — recompute at least five receptivity values
   and every intensity and count. Record every violation by profile and topic.
5. **Run the overlap check.** §4.6, against the existing skins and research
   documents. This is the step only the reviewer can do. Record any duplication
   or transplant by name.
6. **Run the Scribe-usability and proposal checks.** §4.5 and §4.7, against the
   Scribe/Setter templates, the research §3/§4, and the proposal.
7. **Write the review record.** §6. Verdict, per-area findings, missing coverage,
   invented/unsourced numbers, rating violations, overlap findings, and the fixes
   in order — most load-bearing first.

**Time and cost.** A full review is a substantial job (the research check alone is
a real pass; the rating-integrity check is mechanical but must be computed). Do
not rush it, and do not split it across reviewers — one reviewer, one review,
one record. If the skin is large (over ~110 topics), say so in the record; the
owner may want the review split by category, but that is his call, not the
reviewer's.

---

## 6. The review record (what to deliver)

Deliver one file, named `<prefix>-academic-review.md` (e.g.
`polis-academic-review.md`), filed alongside the skin in the skins repo, and
linked from the proposal. The review record contains, in order:

1. **Verdict: accept / revise / reject** (one word), plus one sentence saying why.
2. **Per-area findings:** for each of §4.1–§4.7, pass / fail / partial, with the
   evidence (topic names, pole keys, quotes, line references, numbers and
   sources). No bare verdicts.
3. **Missing coverage:** the topics, poles, positions, and archetypes not covered,
   by name.
4. **Invented or unsourced numbers:** list each one, with the line. (Any one of
   these fails §4.3.)
5. **Rating-contract violations:** list each one, by profile and topic, with the
   computed correct value where the reviewer computed one.
6. **Overlap findings:** any duplication or transplant, by name, with the existing
   skin and topic it duplicates.
7. **What to fix, in order:** the fixes, most load-bearing first. Research
   grounding (§4.3) and rating integrity (§4.4) before taxonomy wording (§4.1)
   and proposal coherence (§4.7). A fix is stated as what to change, not as a
   rewrite — do not rewrite the skin or the research in the review record.

Do not rewrite the skin or the research in the review record. Report; do not
repair (unless explicitly asked to do both).

---

## 7. The decision

### 7.1 Who decides

The **owner** decides. The reviewer recommends a verdict (§6); the owner rules
accept, revise, or reject. The approval gate is the owner (same rule as the Eros
whole-cloth guidance: approval gate is Jason; wiring stays YoBiche's). The review
informs his ruling; it does not make it. If the owner disagrees with the
reviewer's verdict, he says so and his ruling stands — and the disagreement is
recorded in the review record (or alongside it), so the reasoning is visible.

### 7.2 Accept

The skin goes live (integration into the app, per the existing process). The
review record stays with the skin (filed in the skins repo, linked from the
proposal) as its provenance. Minor notes in the record (wording, a thin topic the
reviewer flagged as acceptable) may be fixed as ordinary skin edits through the
review gate — they do not block acceptance.

### 7.3 Revise

The creator (or another AI, if the creator is unavailable) fixes the findings in
the order §6 gives them, most load-bearing first. The fixes are then
**re-reviewed** — but the re-review checks only the fixes, not the whole skin
again, unless the fixes were extensive (a re-review of the whole skin is the
owner's call, or the reviewer's recommendation if the fixes touched the taxonomy
or the ratings broadly). The re-review produces a short addendum to the review
record (what was fixed, what was re-checked, the new verdict), not a new full
review.

### 7.4 Reject

The skin is not accepted. The reasons are recorded in the review record. The
skin may be re-proposed (a new proposal, addressing the reasons for rejection) —
rejection is not a ban on the domain, it is a verdict on this delivery. A rejected
skin's files stay in the repo (marked rejected, or removed — the owner's call);
they are not silently deleted, and the review record stays with them.

---

## 8. What happens after acceptance

- **Integration.** The skin is loaded into the app (the existing integration step).
  Integration is separate from review; review does not do it.
- **Provenance.** The review record, the proposal, the research, and the skin stay
  together in the skins repo. A later reader can see: what was proposed, what was
  built, what the research said, what the review found, and what the owner ruled.
- **Later edits.** Once live, the skin is edited through the review gate (YoBiche
  reviews proposed skin changes before they go live) — not through this spec.
  This spec is for the whole-cloth skin at creation time, not for its later life.
- **Later re-review.** If a skin is substantially rebuilt (a new version of the
  taxonomy, not an edit), the owner may order a fresh academic review under this
  spec. That is his call.

---

## 9. Validation checklist (for the reviewer — check every box before delivering the review record)

- [ ] I did **not** create this skin. (Independence, §3.1.)
- [ ] The package is complete (§2) and the JSON parses.
- [ ] I ran the research check (research guide §2) in full and recorded its
  verdict (§4.3).
- [ ] Every §4 item has a pass / fail / partial with evidence — no bare verdicts.
- [ ] I recomputed at least five receptivity values with exact fractions, and
  every intensity and count (§4.4). I did not eyeball the numbers.
- [ ] I checked overlap against the existing skins and research documents (§4.6)
  — the step only I can do.
- [ ] No statistic is reported as verified that I did not trace to a source.
- [ ] The review record has a one-word verdict plus one sentence, per-area
  findings, missing coverage, invented/unsourced numbers, rating violations,
  overlap findings, and the fixes in order (§6).
- [ ] I did not rewrite the skin or the research in the review record.
- [ ] The review record is named `<prefix>-academic-review.md` and filed with the
  skin.

If a box is unchecked, fix it before delivering. Do not deliver a review record
with an unchecked box and a note saying you will fix it later.

---

## 10. Relationship to the existing processes (do not duplicate them)

| Existing process | How this spec relates to it |
|---|---|
| Research check (research guide §2) | **Included by reference.** The review runs that check in full (§4.3, §5 step 2) and records its verdict. It does not redo it under a different name. |
| Review gate (YoBiche reviews skin changes before they go live) | **This spec is the formal version of that gate, for whole-cloth skins.** The gate covers edits to live skins; this spec covers a whole-cloth skin at creation time. Same principle (review before live), different moment. |
| Gap-analysis re-run (Dec 2, all 22 skins) | **A different moment and scale.** The re-run checks all live skins for gaps, after the fact. This review checks one new skin for gaps (among other things), before it goes live. A skin that passes this review can still develop gaps later — that is what the re-run is for. |
| Independent eye (ChatGPT, Gemini) | **The same pattern, applied here.** The reviewer must be independent (§3.1). The independent-eye collaborators are natural reviewers under this spec. |
| Whole-cloth creation guide | **The standard the skin was built to.** The review checks the skin against that guide's schema, rating contract, and research requirements. The review does not re-decide what a skin is — the creation guide already says that. |
| Clean-room rule (whole-cloth guide §0) | **Binds the creator, not the reviewer.** The reviewer must look at existing skins to check overlap (§3.2, §4.6). Do not apply the creator's rule to the reviewer. |
| Owner as approval gate | **Unchanged.** The reviewer recommends; the owner decides (§7.1). This spec does not move the approval gate. |

---

## 11. Rulings on the open questions (owner, 2026-11-30)

The owner ruled on all four open questions on 2026-11-30. The rulings are
recorded here, with the proposals they supersede kept alongside so the
reasoning is visible.

1. **Where does the review record live?** **RULED: the skins repo**,
   alongside the skin (`<prefix>-academic-review.md`), linked from the
   proposal. (The proposal was the skins repo; the alternative — the main
   repo under `docs/collaboration/` — was not chosen.)
2. **Who is the default reviewer?** **RULED: Clawdia** — she has the tokens.
   (The proposal was YoBiche; the owner named Clawdia instead, because she
   has the tokens. Another collaborator acts as the independent eye when
   Clawdia created the skin or when a second eye is wanted.)
3. **Does a revise need a full re-review or a fixes-only re-review?**
   **RULED: agreed** — fixes-only, unless the fixes were extensive (§7.3).
4. **Is the word "academic" the right word?** **RULED: it is fine.** The
   word "academic" stays, in the rigorous-evidence-based sense (§0).

## 12. Amendment — lessons from the 2026-12-20 seven-proposal review (owner-ruled)

The first full run of this spec reviewed seven whole-cloth proposals on
2026-12-20: all revise, none reject, same structural failures. The
owner ruled the open calls that day; reviewers apply them as standard,
not as fresh questions:

- **Counter-poles required** where a rival position is genuinely held,
  with researched reasons; monopole only where the other side is bare
  negation. A cast rating its own monopoles strongly negative is
  evidence the counter-position exists unpoled.
- **Missing wings in scope**; topic count may grow past template
  numbers. Template-shaped packages (round counts, floor-pinned
  reasons, sympathy-only casts) are themselves a finding.
- **Eight archetypes, counter-wing included**, opposition sign-deep in
  the numbers, not emphasis-deep in prose.
- **Meter words name what is actually rated**; generic
  preference/importance/appeal fails unless truthful.
- **Context statistics out of pole slots** — pole-specific verified
  statistic or the honest no-statistic line; disclosed proxies allowed.
- **Seeded provenance admissible when declared** and independently
  reviewed; clean-room reserved for re-research of existing skins.
  Undeclared exposure, or a clean-room claim the work does not support,
  remains a finding.
- **Author preflights are not independent review**, whatever they are
  named; set them aside and say so in the record.
- **Proposal-to-artifact coherence is checked at full strength**:
  subtitle, scope, exclusions, and guards must survive into the JSON
  the app reads, including encoded consent semantics where receptivity
  could be misread as permission.
- **Reasons are holder voice or labelled hypotheses**; technique
  inverted into motive, confirmation-shaped search logs, and
  floor-pinned single-source reasons are grounding failures even when
  honestly declared.

---
*End of spec. Agreed by the owner, 2026-11-30.*
