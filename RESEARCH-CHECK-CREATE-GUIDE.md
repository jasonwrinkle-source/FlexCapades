# Research Check/Create Guide — based on a given structure

> **For:** an AI given a research structure (a template) and asked to either **check**
> existing research against it, or **create** research that follows it.
> **Lives in:** both the main repo (Sexcapades-Web) and the skins repo (capades-skins).
> **Companion:** `FRESH-AI-WHOLE-CLOTH-SKIN-GUIDE.md` (the whole-cloth skin guide).
> The structure below is the same one that guide's §3 defines. Do not invent a
> different structure.

---

## 0. The two tasks (do not confuse them)

This guide covers **two** distinct tasks. Say which one you are doing before you start.

- **CHECK:** you are given existing research and a structure. You verify whether the
  research follows the structure, and you report what is missing, wrong, or
  non-conforming. You do **not** rewrite the research (unless asked to). You produce
  a check report.
- **CREATE:** you are given a structure and a skin (its topics, archetypes, and
  samples). You write research that follows the structure, for that skin. You produce
  a research document.

A CHECK that finds gaps does not automatically become a CREATE. If you are asked to
check, check. If you are asked to create, create. If you are asked to do both, check
first, then create to fill the gaps the check found — and say so.

---

## 1. The given structure (the standardized research format)

The research document for a skin is named `<prefix>-research.md` and has these
sections, **in this order**. This is the structure. Do not reorder, rename, or omit
a section. If a section has nothing to say, write that explicitly (e.g. "No gaps
found.") — do not delete the section.

### 1.1 §1 Domain framing (short)
- What the domain is, in plain words.
- What the skin's meter word means here.
- What counts as a position in this domain, and what does not.
- The skin's stance (the perspective the skin takes — name it).

### 1.2 §2 Topic rationale (one short paragraph per topic, grouped by category)
- For **every** topic: why it is on the map, and what its poles mean (one plain
  sentence per pole).
- Grouped by the skin's categories, in the skin's category order.

### 1.3 §3 Reasons and statistics backing each position (the load-bearing section)

**Research each pole first.** Ask separately for each pole, “Why might someone choose or value this position?” Look for distinct motivations, including less common ones. Put each reason under the pole it explains. When the same value leads people toward different poles, explain each connection in its own holder’s terms.

**Use an optional “Whole topic” list** for a reason that explains why the question matters or the mood, concern or expectation someone brings to it, without favoring a particular pole. Record it once. Do not count it as coverage for any pole or assume everyone shares it. If the speaker’s perspective is unclear, flag it for review.

Illustrative example for character voices (invented to show placement only)

- **Perform them** — “Changing my voice helps me find the words my character would use.”
- **Hear them** — “I can follow which character is speaking when several of them are arguing.”
- **Whole topic** — “I come to the table hoping we can be silly together without anyone feeling judged.”

Keep searching while sources reveal distinct motivations. Retain up to 32 reasons across the topic, including its poles and any shared entries. There is no quota. Document evidence gaps and flag overflow for review.

- For **every** topic, for **each pole**: plain reasons (steelmanned, in the
  holders' terms) — as many as the position genuinely has: at least 2, typically
  3–5, more when there are more distinct claims, and **no fixed maximum** — plus
  any real statistics (number + source name + year), plus one sentence on what
  would move a holder. Never pad: no split claims and no filler to reach a count.
- If no reliable statistic exists for a pole, write `No reliable statistic found.`
  Do **not** invent a number.
- The reasons are **individual items, authored separately from the start**: at
  least 2 per pole, typically 3–5, and as many more as the position genuinely
  has — there is **no fixed maximum** — each a single claim in the holders' terms
  that reads correctly on its own — never a flowing paragraph to be chopped up
  later, and never two claims bundled into one item. The skin file carries the same items in its per-topic `research`
  object — the `reasons` string (the items joined by `"; "`) and the itemised
  `reasonList` — and §3 and the embedded object must agree item for item (see the
  whole-cloth guide §2.6).
- A statistic, a definition, or commentary about the topic is **never a reason**.
  Statistics live in the statistic line; definitions in the topic's own text. A
  reason is a claim a holder would actually make.
- Verify every statistic against its named source (number, population, year) as
  you write. Write `No reliable statistic found.` only after two distinct searches
  have failed, and record the searches tried (in §5 or §6).

### 1.4 §4 Archetype research (one short section per archetype)
- Who/what the archetype is and what it stands for.
- Why it holds its positions (tied to §3).
- What it is receptive to (and why) and what it is closed to (and why).
- Its emblem file name.

### 1.5 §5 Gap analysis (short)
- Positions with no archetype embodying them.
- Topics that are thin, and what would fill them.
- What was deliberately left out, and why.

### 1.6 §6 Sources
- Every statistic's source (name + year + where to find it).
- Every reason's grounding (text, author, or tradition).
- Do not cite a source you did not actually draw on.

**Sizing:** a skin's research often runs roughly **13–18 KB** (about 4,000 tokens),
but complete coverage outranks size: a document that covers every topic and pole
may run far longer, and that is correct. §3 is the bulk. §1 and §5 are short.

**Clean-room note for CREATE:** you **must** read the skin you are researching
(its topics, poles, archetypes, and ratings) — you cannot write research for a skin
you have not read. But do **not** copy from other skins' research documents. Each
skin's research is its own. Do not import another skin's framings, reasons, or
wordings. (For whole-cloth skin creation — making a new skin from scratch — the
stricter rule applies: do not look at any prior skin at all. See the whole-cloth
guide §0. This guide is for research on a *given* skin, so reading that skin is
required, not forbidden.)

---

## 2. How to CHECK research (against the given structure)

Work through the list in order. For each item, record **pass**, **fail**, or
**partial**, with the evidence (a quote or a line reference). Do not give a bare
verdict without evidence.

### 2.1 Structure check
- [ ] The document has all six sections (§1–§6), in order, with those headings.
- [ ] No section is missing, renamed, or merged into another.
- [ ] The filename is exactly `<prefix>-research.md`.

### 2.2 Coverage check
- [ ] §2 covers **every** topic in the skin (compare against the skin JSON's topic
  list — count them; the counts must match).
- [ ] §3 covers **every** topic and **every** pole on each topic (no pole skipped).
- [ ] §4 covers **every** archetype in the skin (compare against the skin JSON's
  `samples` with kind `"archetype"` — counts must match).
- [ ] §5 exists and names gaps (or explicitly says "No gaps found.").

### 2.3 Reasons and statistics check (§3 — the load-bearing section)
- [ ] Each pole was researched separately. Any whole-topic reasons explain a shared context or mood and appear only once. Ambiguous cases are flagged for review.
- [ ] Every pole has distinct, grounded reasons, written in the holders' terms (steelmanned, not
  caricatured). Flag any reason that is a straw man or a dismissal.
- [ ] Every pole has at least 2 reasons, written in the holders' terms
  (steelmanned, not caricatured). There is **no maximum count** — do not fail a
  pole for having more than 4 reasons. Fail on padding instead: a claim split in
  two, filler that adds no distinct claim, or a near-duplicate of another reason
  on the same pole. Flag any reason that is a straw man or a dismissal.
- [ ] Each reason is a single standalone claim. Flag any reason that bundles two
  claims into one item (watch for two claims joined by ", and"), any reason that
  is really a statistic, a definition, or the topic's own description or hovertip
  text restated, and any template reason that could be pasted onto another pole
  unchanged.
- [ ] Where the skin carries the embedded `research` object, its `reasons` string
  and `reasonList` agree with §3 item for item — same items, same order, same
  words — and every reason id follows `R:<topic-id>:<pole-key>#<n>`.
- [ ] Every statistic has a number **and** a source (name + year). Flag any number
  with no source, or a source with no number.
- [ ] No statistic is invented. Verify **every** statistic against its cited
  source — the number, the population it describes, and the year — wherever
  verification is feasible; where it is not feasible for all, verify as many as
  you can, spot-check at least three, and note which you could not verify and
  why. A statistic that does not match its source counts as invented. An invented
  statistic is a **fail** of the whole document, not a minor note.
- [ ] Every pole has a "what would move a holder" sentence. Flag any pole missing it.
- [ ] Poles with no reliable statistic say so explicitly (`No reliable statistic
  found.`) rather than leaving the statistic blank or inventing one — and the
  marker is backed by two distinct recorded searches. An unrecorded marker is a
  partial, not a pass.

### 2.4 Archetype check (§4)
- [ ] Each archetype's "why it holds its positions" ties back to §3 (it cites the
  reasons, not just restates the positions).
- [ ] Each archetype names what it is receptive to **and** what it is closed to,
  with a why for each. Flag any archetype that only lists positions.
- [ ] Each archetype's emblem file name is given and matches an actual emblem file.

### 2.5 Sources check (§6)
- [ ] Every statistic cited in §3 appears in §6 (no orphan statistics).
- [ ] Every source in §6 is actually drawn on in the document (no padding).
- [ ] No source is cited that the author did not use.

### 2.6 Sizing check
- [ ] The document's size follows its coverage. If it is far smaller than the
  skin's topic and pole count requires, flag thinness (usually §3 under-filled).
  Do not flag size alone as bloat when coverage is complete; flag padding only
  where §2 or §4 repeats material without adding coverage.

### 2.7 The check report (what to deliver)
Deliver a short report (not a rewrite) with:
1. **Verdict:** pass / fail / partial (one word, plus one sentence).
2. **Per-section findings:** for each of §1–§6, pass/fail/partial with evidence.
3. **Missing coverage:** the topics/poles/archetypes not covered, by name.
4. **Invented or unsourced numbers:** list each one, with the line.
5. **What to fix, in order:** the fixes, most load-bearing first (§3 gaps before
   §1 wording).

Do not rewrite the research in the check report. Report; do not repair (unless
explicitly asked to do both).

---


### 2.8 Appropriateness and conglomeration check (amendment, 2026-12-17)

*Added 2026-12-17 from two audits of the existing skins: the appropriateness
scans (26 skins, 556 of 1,880 topics flagged) and the
conglomeration/expression-loss audit (238 multi-pole and identity topics,
99 flagged). When CHECKing a skin's research, also check the skin's topics
themselves against this list and report flags by topic name; when CREATEing,
treat it as a pre-flight list the research must not paper over. The
authoring version lives in the whole-cloth guide §7.1.*

- [ ] **One question, one kind.** Flag any topic whose poles mix kinds —
  role + appetite + dynamic + identity + belief + practice + sensation on
  one widget. Bad example: "BDSM archetypes" (roles, appetites, a dynamic,
  and fluidity itself on one radar). Sound example: Dietary Identity (one
  kind, dietary pattern). A clean 2×2 or competing answers to one question
  passes.
- [ ] **No self-declared identity topics.** Flag rated topics asking which
  archetype/type/tradition/home-branch the rater claims. Archetypes must
  fall out of ratings on concrete topics; identity labels belong in
  unrated profile fields. Topics about how archetypes are used pass.
- [ ] **No conglomerate double-counting.** Flag umbrella topics whose poles
  are each covered by finer topics, unless the umbrella is explicitly
  unscored (headline/priority). Flag meta/combo poles ("Pluralism",
  "Portfolio", "Both", "Hybrid") that double-count neighbours. Priority
  radars pass only if excluded from scoring.
- [ ] **Expression loss named.** Where research proposes merging, lumping,
  or retiring topics, check it names what finer expression dies — including
  abstract appetite (e.g. pain as such) that fine-grained implement topics
  do not cover. A conglomerate carrying expression no finer topic holds
  must not be retired before gap topics or profile fields exist.
- [ ] **Shape fits the question.** Flag forced axes where compatible
  positions cannot both be affirmed (needs independent sliders), missing
  middle/other side, two questions in one topic, false spectra, and
  scope-partitioned poles. Flag pole counts forced into 2–4 or padded to
  fill a widget; same-kind radars of 5–10 poles are legitimate.
- [ ] **Additions audited harder.** Topics added after a skin's core spine
  flagged at 67% in the Nous pilot vs 15% for core. Weight the check
  toward later additions and say so in the report.
- [ ] **Reasons grounded, proxies labelled.** Per §2.3, plus: a proxy
  statistic passes only if disclosed as a proxy with its real population;
  flag undisclosed proxies, wrong denominators, and opposite-pole figures.
  Reasons must be recognisable in speech (matched in conversation,
  taggable as influential by the person).
- [ ] **Migration law respected in any proposed revision.** Archive-not-
  average; additive poles keep ratings, new poles at no position; splits
  archive the parent, children unrated; merges never average; missing
  rating is "no position", never neutral, never inferred.

---

## 3. How to CREATE research (following the given structure)

You are given a skin (its JSON: topics, poles, archetypes, samples, ratings) and
the structure in §1. Write the research document for that skin.

### 3.1 Before you write
- Read the skin JSON fully: every topic, every pole, every archetype, every sample,
  and the ratings. You cannot write research for a skin you have not read.
- Read the skin's meter word and domain framing (from the skin JSON's `about` and
  `meter`). The research must match the skin's own stance, not import another's.
- Do **not** open other skins' research documents. (See the clean-room note in §1.)

### 3.2 Write in order (§1 → §6)
- **§1 first.** Settle the domain framing and the skin's stance before you write
  any topic rationale. If you cannot state the stance in one sentence, stop — you
  do not understand the skin well enough yet.
- **§2 next.** One short paragraph per topic, in the skin's category order. Keep each
  paragraph to 3–5 sentences. Do not write §2 as a list of definitions; say why the
  topic is on the map.
- **§3 next (the bulk).** For each topic, for each pole: the reasons (at least 2,
  typically 3–5, more when the position has more distinct claims — **no fixed
  maximum**, and never padded), the statistics (real numbers with sources, or an
  explicit "No reliable statistic found."), and what would move a holder. Work topic by topic,
  pole by pole. Do not skip a pole because it is unpopular. Write each reason as
  its own standalone claim — one claim, readable alone; never bundle two claims
  into one reason, and never pad a reason with the topic's own description or
  hovertip text. Verify each statistic against its source as you write it; the
  no-statistic marker is allowed only after two distinct searches have failed,
  and you record those searches in §5 or §6.
- **§4 next.** One short section per archetype. Tie every "why it holds this
  position" back to §3. Name receptivity and closedness, with whys.
- **§5 next.** Name the gaps honestly. If a position has no archetype, say so. If
  you left something out deliberately, say what and why.
- **§6 last.** List every source you actually used. Do not pad the list.

### 3.3 Rules for creating (do not break these)
- **Do not invent a statistic.** If you do not have a real number from a real
  source, write `No reliable statistic found.` An invented number is worse than none.
- **Steelmanned, not caricatured.** Every position's reasons must be written as its
  holders would write them. If you cannot state a position's case fairly, you do
  not understand it — go read more before you write it.
- **Attribute.** Every reason belongs to a holder. Do not write unattributed
  "some people think" — name whose position it is (the pole, the archetype).
- **Scribe-usable.** The Scribe lists reasons and statistics per position, item by
  item. So write §3's reasons as a short list of separate items — one claim each —
  and statistics as number + source. The same items go into the skin's embedded
  `reasonList` (§3.5); §3 written as liftable items is what makes that possible.
  Do not bury the reasons in flowing prose the Scribe cannot lift.
- **What never becomes a reason.** A statistic, a definition, or commentary about
  the topic (including its own description or hovertip text) is not a reason and
  must not appear as one. A reason is a claim a holder of the pole would actually
  make.
- **Verify as you write.** Every statistic is checked against its named source —
  number, population, year — during creation, not left for a checker to catch.
  `No reliable statistic found.` requires two distinct failed searches, recorded
  in §5 or §6.
- **Sizing.** Coverage first: cover every topic and pole even if the document runs
  well past 25 KB. If it grows, trim padding in §2 or §4 — never §3 coverage.
- **Sources.** Every number has a source (name + year). Every source was actually used.

### 3.4 What to deliver
- One file: `<prefix>-research.md`, in the skins repo root.
- Nothing else. Do not deliver a rewritten skin JSON, and do not edit the app's files.
  (If the check found the skin JSON itself is wrong — a missing topic, a wrong pole —
  report that in the check report; do not silently fix the skin while writing research.)
- **The embedding pass is a separate, later operation.** The research you deliver
  here is later embedded into the skin JSON as the per-topic `research` object
  (`reasons`, `statistic`, `move`, `reasonList`) — by the project, under the same
  rules, not by this research sweep. Do not rewrite the skin JSON yourself. When
  that pass, or any later rework, subdivides, merges, or excludes reasons, the F1
  lineage rule governs the ids (§3.5).

### 3.5 Reason ids and later rework (the F1 rule)

Each item in a `reasonList` carries an id: `R:<topic-id>:<pole-key>#<n>`. While a
skin is still unshipped, a rework may subdivide, merge, or exclude reasons and ids
may shift — but the rework must leave **tombstones**, a record of each superseded
(id, text) pair, and must record any statistic, definition, or commentary kept out
of the list as an **excluded span** (kept verbatim where it belongs). Once a
reasonList has shipped (merged and deployed), its ids are **frozen**: an id is
never reassigned to a different reason, and a retired id is never reused.

---

## 4. File format and location (standardized)

| File | Location | What it is |
|---|---|---|
| `<prefix>-research.md` | skins repo root | The research document (§1 structure). |
| `<prefix>capades.json` | skins repo root | The skin file (see the whole-cloth guide §2). |
| Check report | (delivered in chat / as a file alongside, named `<prefix>-research-check.md`) | The check report (§2.7). Only when asked to check. |

Naming: `<prefix>` is lowercase and matches the skin id (e.g. `polis`, `chem`).
Keep filenames exactly as shown — no dates, no version suffixes.

---

## 5. Validation checklist (for CREATE; for CHECK, use §2)

- [ ] Each pole was researched separately. Any whole-topic reasons explain a shared context or mood and appear only once. Ambiguous cases are flagged for review.

- [ ] The document has all six sections, in order (§1).
- [ ] §2 covers every topic; §3 covers every topic and every pole; §4 covers every
  archetype.
- [ ] Every pole has at least 2 steelmanned reasons (typically 3–5; more is right
  when the position has more distinct claims — no maximum, and no padding) and a
  "what would move a holder" sentence.
- [ ] Every statistic has a number and a source; no statistic is invented; poles with
  no statistic say so explicitly.
- [ ] Every pole's reasons are separate standalone items (one claim each), matching
  the skin's `reasonList` item for item where the embedded object exists.
- [ ] No reason is a statistic, a definition, topic commentary, or template text.
- [ ] Every statistic was verified against its named source during creation; every
  `No reliable statistic found.` follows two recorded failed searches.
- [ ] §4 ties each archetype's "why" back to §3 and names receptivity and closedness.
- [ ] §6 lists every source actually used, and no source that was not used.
- [ ] The document covers the skin completely; its size follows from that coverage
  (padding trimmed, coverage never).
- [ ] I did not copy from another skin's research document.

If a box is unchecked, fix it before delivering.

### 5.1 Lessons from the 2026-12-20 whole-cloth reviews (amendment, owner-ruled)

*The seven-proposal review of 2026-12-20 found research that was honest
about its limits and still not grounded. These rules are the fix; they
bind CREATE, and CHECK flags their absence.*

- [ ] **Holder voice, gathered — not inferred.** Every reason traces to
  a source where holders say it, with a passage-level locator. A reason
  coded from editorial inference is a hypothesis: label it a design
  proposal in the data or replace it. Beware the **technique-inversion
  trap** — practitioner guidelines say what the practitioner should do,
  not why the holder wants it; inverting one into the other without
  holder-side evidence is invention wearing a citation. One small study
  cannot carry a quarter of a skin's reasons.
- [ ] **Searches discover; they do not confirm.** Log queries that could
  have found the counter-position: holders' own synonyms, the
  harms/dislike angle, the other side's vocabulary — and how each
  source was actually found. A search log embedding finished reason
  text is circular and backs nothing, including no-statistic markers.
- [ ] **Thin poles are deepened or flagged, never padded.** Reasons at
  the floor, single-source, skin-wide, mean the research stopped early.
  Deepen from real sources (floor 2, typically 3–5, no maximum, no
  padding) or name the pole thin in §5 with what would fill it.
- [ ] **Context statistics stay out of pole slots.** Domain-general
  numbers belong in the research as context. A pole's statistic slot
  holds a pole-specific verified number (source, year, population,
  caveats) or `No reliable statistic found.` — never a context figure
  endorsing one side, and never asymmetrically: one pole carrying a
  number while its counter-pole carries the no-statistic line is a
  halo, not evidence. Disclosed labelled proxies remain allowed.
- [ ] **The artifact carries what the research promises.** Scope,
  exclusions, subtitle, and guards stated in prose must appear, at the
  same strength, in the skin JSON the app reads. CHECK compares
  proposal, research, and artifact against each other and flags every
  weakening in transit — including consent semantics: what a rating
  authorizes and what it never does must be encoded, not implied.
- [ ] **Verify numbers independently.** Recompute counts and placements
  outside the author's own validator; trace every statistic to its
  source before reporting it verified. An author preflight, however
  careful, is a self-check — CHECK and review records say so and do
  not treat it as independent review.

---
*End of Guide 2.*
