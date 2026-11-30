# Rating coherence audit — the non-Quest skins

Author: Clawdia (subagent pass), 2026-11-30. Audit only — nothing in
any skin, app file, or shared record was changed.

Scope: the 21 production skins other than Quest (audited separately
the same day) — Aesth, Bio, Chem, Dance, Dharma, Experi, Fast, Flex,
Fores, Lingua, Matter, Nous, Philos, Polis, Praxi, Quanta, Sex, Simul,
Tech, Theori, Voca. SageCapades is excluded (a proposal under separate
review/revision). Sources: the canonical skin JSONs in
`capades-skins` (remote main). Method mirrors the Quest audit brief
(`QUEST-RATING-COHERENCE-AUDIT.md`): computation first, judgment
second; each skin's existing design is steelmanned before it is
flagged. Hovertip gap counts are taken from
`HOVERTIP-CATALOGUE-2026-11-30.md`, not recounted.

**Coverage: 1,618 topics, 300 sample/archetype profiles, ~31,000
stored ratings.**

## Cross-cutting mechanical results

| Check | Result |
|---|---|
| Rating keys resolve to a topic in the same file | Clean everywhere except Sex (53 ratings resolve only through the app's legacy-id map — see Sex) |
| Sample `count` = number of stored ratings | Clean in 19 skins. **Matter: all 16 samples stale (count is exactly 2 below the rating count). Praxi: all 13 samples stale (exactly 3 below)** |
| Stored shape matches the declared form | Clean except: Polis `xpo0053` (10 samples store 1 of 3 poles), Sex `t0430`/`t0334` (declared `single`, built and rated as multi-pole), Fast (two encodings for one widget), Fores (three encodings for its monopole topics) |
| Intensity = first-declared pole at max \|value\| (owner-confirmed tie rule) | **153 stored intensity values deviate**, all the same signature: on an exact ± tie they store the *positive* pole instead of the first-declared one. Concentrated by topic, not scattered — certain topics were plainly generated in a separate pass with the other convention. Per skin: Fores 43, Quanta 40, Simul 36, Dharma 14, Experi 12, Theori 6, Bio 1, Polis 1. No authored pole value is wrong; only the derived intensity field |
| Receptivity derivable from advocacy under one per-topic openness, exact fractions, round-half-even | 27 of ~19,600 advocacy/receptivity ratings deviate, all by exactly ±1 on individual poles at a single implied openness (0.35 or 0.70) — rounding drift in generation, not a structural break. Aesth 8, Fores 17, Polis 1, Tech 1 |
| Widget name vs pole count | `star-radar` carries 6–7 poles in 6 topics across Chem, Matter, Praxi, Quanta (×2), Theori, while 5-pole topics elsewhere use the same name and 6/7-pole topics elsewhere use `hexad-radar`/`heptad-radar`. Lingua uses legacy widget names (`line`, `switchbox`, `sliders`) on 14 topics where every other skin uses `trilinear-line` / `xy-switchbox` / `linear-sliders`. Philos has a one-off widget name `puck` (`xph0022`) |
| Per-topic meter overrides | None exist outside Quest. Every construct-vs-meter question below is therefore about the skin's single global meter word |

A recurring judgment pattern, named once here: **the qualified pole
at the end** — trilinear lines whose third pole is the blend,
compromise, or qualified position that belongs in the middle
(`xbi0018`, `xex0009`, `xfa0029`, `xfo0116`, `xli0029`, `xli0037`,
`xma0030`, `xth0032`, `xth0034`, `xvo0030`, `xae0046`). Caution from
the Quest implementation: a line position is stored geometry, not a
pole key, so a bare pole reorder would scramble stored ratings.
Any fix must convert geometry (as Quest's Build optimisation was
converted to a triangle) or leave the order alone.

---

## aesthcapades — 50 topics, meter "taste"

**Verdict:** mechanically near-clean; a cluster of theory topics
whose three rival accounts are laid on a line.

Mechanical: counts, keys, shapes, intensity all clean. Derivation:
8 ratings deviate by ±1 (Postmodernism on `xae0035`; The Formalist
Purist on `xae0018`, `xae0020`; The Everyday Epicurean on `xae0008`,
`xae0012`, `xae0013`, `xae0021`, `xae0039`). Hovertips: no gaps.

Judgment findings:

- **xae0049 Tragedy / xae0050 Comedy** — *Incoherence:* the poles are
  three rival theories (Catharsis | Affirmation | Impossible now;
  Superiority | Incongruity | Relief), not points on one dimension; a
  line placement between "superiority" and "relief" means nothing.
  *Strongest defense:* the topics ask "what is tragedy/comedy *for*"
  and a rater's lean among theories is a real position; the line is
  the family's default three-pole form. *Recommendation:* convert
  both to triangles (positions can blend — a holder can think comedy
  is incongruity *and* relief), preserving stored pole values.
- **xae0046 What art knows** — *Incoherence:* pole order [Art gives
  knowledge | Art gives no knowledge | Emotional knowledge] puts the
  qualified position last; on the knowledge dimension the order runs
  gives → emotional → none. A member of the qualified-pole-at-the-end
  pattern. *Defense:* the order may read as descending strength of
  claim. *Recommendation:* leave the order (line geometry) and note
  it, or convert to a triangle in the same pass as xae0049/50.
- **xae0039 Original Aura vs. Remix** — *Incoherence:* [Singular
  Physical Aura | Open Remix & Collage | Generative Co-Creation] —
  remix and generative co-creation are siblings, not a midpoint and
  an end. *Defense:* the line can be read as decreasing attachment
  to the singular hand-made object. *Recommendation:* retain with
  the reading stated in the hovertip, or make it a triangle; weakest
  of this skin's three flags.

## biocapades — 46 topics, meter "perspective"

**Verdict:** one genuine false continuum; otherwise the cleanest of
the science skins.

Mechanical: everything clean except **1 intensity value**
(The Bio-Precautionary & Deep-Ecology Skeptic, `xbi0027`,
receptivity). Derivation 276/276 exact. Hovertips: no gaps.

Judgment findings:

- **xbi0002 Origin of life** — *Incoherence:* the question asks a
  likelihood ("how likely is life to emerge?") but the line's poles
  are [Inevitable Planetary Chemistry | Panspermia Seeding | Rare
  Fortunate Bottleneck]: the middle pole is a *mechanism*, not a
  likelihood grade, and panspermia says nothing about how likely
  emergence is (it moves the event elsewhere). *Strongest defense:*
  panspermia functions socially as the middle answer — "life is
  common enough to travel, rare enough to need seeding." *Recommen-
  dation:* re-pole the line as a pure likelihood spectrum
  (Inevitable | Rare but repeatable | Singular fluke) and let
  panspermia stand or fall in `xbi0038` Life's probability, which
  already asks the likelihood question cleanly.
- **xbi0018 Instinct & learning** — *Incoherence:* [Instinct leads |
  Learning leads | Instincts to learn] — the synthesis pole sits at
  the end instead of the middle (qualified-pole-at-the-end pattern).
  *Defense:* "instincts to learn" can be read as the strongest claim,
  beyond "learning leads." *Recommendation:* note only; do not
  reorder a line (stored geometry).
- **xbi0043 What is a biological function?** — *Incoherence:* three
  rival accounts (selected effect, organizational role, designable)
  on a line. *Defense:* they order loosely by how naturalistic the
  account is. *Recommendation:* retain; weakest flag in this skin.

## chemcapades — 76 topics, meter "understanding"

**Verdict:** coherent. Most of its 40 lines are true spectra with a
real middle (hybrid, balanced, case-by-case poles are Chem's house
style and they work).

Mechanical: counts, keys, shapes, derivation (923/923), intensity
all clean. One widget/pole-count mismatch: **`xch0016` is declared
`star-radar` with 7 poles** (the seven subfields of chemistry).
Hovertips: no gaps.

Judgment findings:

- **xch0041 Critical elements** — *Incoherence:* [Design problem |
  Supply problem | Geopolitical problem] are three rival diagnoses,
  not a continuum; a midpoint between "design" and "geopolitical"
  has no meaning. *Defense:* the topic is a triage question and the
  line reads as "where the binding constraint sits." *Recommenda-
  tion:* convert to a triangle; the three diagnoses genuinely blend
  in practice.
- **xch0024 Dual-Use Responsibility** — *Incoherence:* the middle
  pole (Guardrail AI generators) is an instrument aimed at a
  different object than the ends (restrict publication ↔ keep open);
  it is not a midpoint of openness. *Defense:* as policy packages —
  restrict, regulate the new channel, open — they do order by
  restrictiveness. *Recommendation:* retain with that reading; flag
  is minor.

## dancecapades — 86 topics, meter "groove"

**Verdict:** the give/receive system is the most disciplined in the
family (40 topics, labels uniformly lead/follow or a true verb pair —
ask/be asked, dip/be dipped, lift/be lifted; no asymmetric or blank
pairs). Three line topics and one missing question are the flags.

Mechanical: counts, keys, shapes all clean; no stance-shape ratings
to derive. 63 topics have no hovertip (catalogue) — nearly all are
single/give-receive genre and activity topics, the same newcomer-
comprehension gap the Quest audit found on its cross pairs.

Judgment findings:

- **xda0034 Reggaeton** — *Incoherence:* the topic has **no question
  text at all** (the only one of 86); every sibling genre topic
  carries its evocative "do you lead it, follow it, or switch?"
  prompt. *Defense:* none beyond oversight — the name alone may be
  thought self-explanatory. *Recommendation:* author the question in
  the sibling form; wording only, no rating impact.
- **xda0085 Costume and dress** — *Incoherence:* line poles [Part of
  the dance | Irrelevant | Identity]: both ends say dress *matters*
  (as craft, as identity) and the middle says it doesn't — the line
  folds back on itself. *Defense:* the order can be read as a scale
  of personal investment: integral → none → emblematic. *Recommen-
  dation:* convert to a triangle, where part-of-the-dance and
  identity can blend against irrelevance.
- **xda0084 Floorcraft form / xda0086 Practice and drilling** —
  *Incoherence:* three coexisting formats/methods ([Ronda | Jam
  circle | Lanes]; [Drilling | Social | Improvisation]) laid on
  lines; dancers mix all three. *Defense:* a line can carry "where
  your centre of gravity sits." *Recommendation:* triangles for
  both, or retain with the centre-of-gravity reading; minor.

## dharmacapades — 43 topics, meter "practice"

**Verdict:** mechanically clean except one archetype's intensity
ties; the taxonomy itself is carefully built (its middles are real
middles — Pudgalavada, "both", "sudden awakening, gradual
cultivation").

Mechanical: **14 intensity deviations, all in a single sample**
(Cārvāka / Lokāyata) across 8 topics (`xdh0001`, `xdh0003`,
`xdh0019`, `xdh0023`, `xdh0029`, `xdh0030`, `xdh0031`, `xdh0033`) —
that archetype was authored under the positive-tie convention.
Derivation 473/473 exact. Counts/keys/shapes clean. Hovertips: none
missing.

Judgment finding:

- **xdh0041 Women's spiritual equality** — *Incoherence:* line
  poles [Equal | Restricted (traditional) | Sect-dependent]: the
  third pole is a meta-answer ("it depends on the sect"), not a
  degree of equality, and it sits beyond "restricted." *Defense:*
  for a map of traditions, "sect-dependent" is the empirically true
  answer for several traditions and raters need somewhere to put
  it. *Recommendation:* retain, but recognise the same pattern as
  Quest's "unrated ≠ neutral" problem — a meta-pole absorbs ratings
  that mean "the question doesn't apply uniformly," and downstream
  readers should not read it as a position on equality.

## expericapades — 73 topics, meter "experience"

**Verdict:** coherent; its lines are genuine spectra with hybrid
middles throughout. One topic carries all the mechanical error.

Mechanical: **12 intensity deviations, all on `xex0045`** (6 samples
× advocacy + receptivity) — the topic was generated in the
positive-tie pass. Derivation 770/770 exact; everything else clean.
Hovertips: no gaps.

Judgment findings:

- **xex0009 Detector design** — *Incoherence:* [General |
  Specialized | Hybrid] — the blend pole is at the end, not the
  middle (qualified-pole-at-the-end pattern). *Defense:* "hybrid"
  as the most committed answer (build both) can read as an extreme.
  *Recommendation:* note only; no line reorder (stored geometry).
- **xex0032 Big Science funding** — *Incoherence:* [Fund generously
  | Fund sparingly | Fund differently] — the third pole changes the
  allocation model rather than the amount. *Defense:* it is the
  field's real third position. *Recommendation:* retain; minor.

## fastcapades — 33 topics, meter "discipline"

**Verdict:** derivation-perfect, but the skin stores its own line
topics in two different encodings, and its meter names a virtue
while many topics measure beliefs.

Mechanical: counts, keys, derivation (165/165) clean. **Encoding
split:** of the 7 `trilinear-line` topics, 6 (`xfa0005`, `xfa0006`,
`xfa0013`, `xfa0015`, `xfa0019`, `xfa0025`) store advocacy/receptiv-
ity as the compact `{line: v}` form, while `xfa0029` stores full
per-pole advocacy/receptivity — two shapes for one declared widget
inside one skin. Hovertips: no gaps.

Judgment findings:

- **The encoding split (cross-topic)** — *Incoherence:* a consumer
  reading Fast's line topics must handle both shapes; every other
  stance skin stores line topics per-pole. *Strongest defense:* the
  compact form is the app's own lossy line encoding (it exists in
  the profile layer), and for a true one-dimensional position it
  loses nothing. *Recommendation:* the owner/bridge should name one
  canonical encoding for stance-skin line topics and normalise the
  other six (or the one) at the next bridge pass — a format
  decision, not a rating change.
- **xfa0013 Autophagy timing** — *Incoherence:* line poles [Active
  within 16–24 hours | Requires 48–72+ hours | Unmeasurable outside
  lab biopsies]: the third pole is an epistemic refusal, not a later
  time. *Defense:* it is where a skeptic of the whole autophagy
  discourse honestly lands. *Recommendation:* retain; read the end
  pole as "the question can't be answered," and say so in the
  hovertip if it is ever revised.
- **xfa0029 Does a fast without prayer count?** — *Incoherence:*
  [Does not count | Counts | Depends on intention] — the conditional
  answer belongs in the middle (qualified-pole-at-the-end pattern);
  this is also the one Fast line topic stored per-pole, so it is
  doubly the odd one out. *Defense:* "depends on intention" as the
  most considered position, placed last as a climax. *Recommenda-
  tion:* note only.
- **Meter** — "discipline" measures practice, but `xfa0005` (the
  evidence question), `xfa0013` (autophagy timing), `xfa0016`
  (sleep/cortisol mechanism) ask what the rater *believes* about
  physiology. A low "discipline" reading on a belief topic is
  uninterpretable. *Defense:* the skin's premise is that belief and
  practice travel together in fasting culture. *Recommendation:*
  owner note only — no per-topic meter overrides exist in the
  format outside Quest, so there is no label-only fix available.

## flexcapades — 32 topics, meter "stake"

**Verdict:** mechanically perfect (counts, keys, shapes, derivation
224/224, intensity all clean). The findings are about the skin's
systematic design, which is a survey of app usage wearing stance
geometry.

Judgment findings (both cross-topic, stated once):

- **The non-use third pole** — nearly every topic is a trilinear
  line whose poles run [mode A | mode B | I don't / I don't use it]
  (`xfl0006` Whole room | Pairs only | I don't compare groups;
  `xfl0013`, `xfl0015`, `xfl0016`, `xfl0020`, `xfl0029`, and more).
  *Incoherence:* non-participation is not a point on the dimension
  between the two modes; the line conflates *which* with *whether*.
  *Strongest defense:* for a meta-map whose real construct is
  engagement with the app, the third pole is the low-engagement end
  of a usage spectrum, and the skin says so in its questions ("How
  do you use them?"). *Recommendation:* owner ruling — this is the
  skin's founding design decision, not an error to fix topic by
  topic. If the construct is engagement, the geometry is honest; if
  it is preference, the third pole should be unrated, not a pole.
- **Behaviour questions, advocacy ratings** — the questions ask what
  the user *does* ("Where do you do your rating?", "How often do
  you set it?") while the stance shape records advocacy/receptivity.
  *Defense:* Flex is explicitly the app's self-survey; reported
  behaviour is its intended data. *Recommendation:* none — record
  the construct so downstream readers don't mistake Flex ratings
  for preferences.

## forescapades — 118 topics, meter "belief"

**Verdict:** the largest stance skin and the mechanically noisiest:
the family-wide intensity problem at its biggest, the only ±1
derivation cluster of size, and three coexisting encodings for its
single-pole topics. The taxonomy itself — doctrinal spectra with
real middles — is strong.

Mechanical: **43 intensity deviations** across 14 topics (led by
`xfo0033` Women in religious leadership, 11; `xfo0077` 6; `xfo0020`,
`xfo0035` 4 each). **17 derivation deviations** of the ±1 class
(`xfo0102` for four Sunni samples; The Traditionalist Guardian on
`xfo0017`, `xfo0052`, `xfo0055`, `xfo0058`; The Contemplative
Pilgrim on `xfo0012`, `xfo0022`, `xfo0031`, `xfo0068`, and others).
Counts and keys clean; missing ratings are by design (tradition-
specific documents rate only their own tradition's topics — e.g.
`xfo0072` Sharia is rated by 14 of 58 samples). **Encoding mix:**
the 8 `monopole-slider`/`single` topics store, across samples, all
three of: full per-pole advocacy/receptivity dicts, scalar
`{advocacy: n, receptivity: n}` pairs, and (for 1–2 creed samples
per topic) a bare integer with no receptivity at all. The values
agree across encodings; the shapes do not.
**`xfo0065` The Eucharist is declared `type: single` and
`widget: xy-switchbox` simultaneously**, and is rated per-pole like
a switchbox — the `type` field contradicts the rest of the topic.

Judgment findings:

- **xfo0116 Human origins** — *Incoherence:* [Accept evolution |
  Specially created | Evolution, soul created] — the both-position
  is at the end (qualified-pole-at-the-end pattern). *Defense:*
  theistic evolution can be read as the furthest position from
  pure special creation on a "how much evolution" scale — but then
  "specially created" should be the other end, and the order would
  run created | both | evolution. As declared, the middle is an
  end. *Recommendation:* note only (line geometry).
- **xfo0025 Grace** — *Incoherence:* [Irresistible | Resistible |
  Prevenient] — prevenient grace is a doctrine about *when* grace
  acts, not a third degree of resistibility. *Defense:* the three
  are the live options in the Arminian/Calvinist debate and raters
  sort themselves by name recognition. *Recommendation:* retain;
  minor.

## linguacapades — 40 topics, meter "sensibility"

**Verdict:** mechanically perfect (derivation 200/200; counts, keys,
intensity clean). Its issues are vocabulary drift and two
qualified-pole orderings.

Mechanical: **widget-name drift** — 14 topics use legacy widget
names found in no other skin: `line` (`xli0001`, `xli0010`,
`xli0016`), `switchbox` (10 topics), `sliders` (`xli0033`), where
the family standard is `trilinear-line`, `xy-switchbox`,
`linear-sliders`. If the app normalises the aliases, this is
cosmetic; if any consumer matches widget names exactly, these
topics render differently. Flagged for the bridge, not as a rating
problem. Hovertips: no gaps.

Judgment findings:

- **xli0036 Are there true universals?** — *Incoherence:* [True
  universals (UG) | No universals | Stylistic universals] — the
  third pole is a *kind* of universal, placed beyond "no
  universals." *Defense:* the order descends by strength of the
  universals claimed (deep → none → surface), which is a coherent
  scale if read that way. *Recommendation:* retain with the
  strength reading; weakest of the pattern's instances.
- **xli0029 Immersion vs grammar-first / xli0037 Speech or
  writing?** — *Incoherence:* both put the both-position last
  ([Immersion | Grammar first | Both, in turn]; [Speech primary |
  Writing primary | Both realisations]). *Defense:* "both" as the
  mature synthesis placed as a climax. *Recommendation:* note only
  (line geometry).

## mattercapades — 72 topics, meter "understanding"

**Verdict:** rating content is derivation-perfect; the sample
bookkeeping is systematically stale, and two topics conflate their
questions.

Mechanical: **all 16 samples' `count` fields are wrong by exactly
2** (e.g. count 69 with 71 ratings; count 70 with 72) — two topics
were added after the counts were written, and no count was updated.
Derivation 1051/1051 exact; intensity clean; keys resolve.
`xma0008` is a `star-radar` with 6 poles (widget-name class).
Hovertips: no gaps.

Judgment findings:

- **xma0031 Nuclear waste, safety, and proliferation** —
  *Incoherence:* the topic's own question lists three different
  problems, and the line's poles answer different ones: [Manageable
  | Unmanageable | Proliferation is the real risk] — the third pole
  declines the question the first two answer. *Strongest defense:*
  "the real risk is elsewhere" is a genuine expert position and the
  topic name announces all three subjects up front. *Recommenda-
  tion:* split in any future revision (waste/safety as a line;
  proliferation as its own topic) — a taxonomy decision for the
  owner, not a silent fix.
- **xma0030 More is different** — *Incoherence:* [Reduction | Real
  and irreducible | Real but grounded] — the grounded position is
  the middle view placed at the end (qualified-pole-at-the-end
  pattern). *Defense:* ordering by distance from reductionism.
  *Recommendation:* note only.
- **xma0014 Baseload** — *Incoherence:* [Nuclear & fusion source |
  Centralized grid | Distributed solar + storage] mixes the *source*
  dimension with the *grid topology* dimension; the middle pole is
  compatible with either end's source. *Defense:* in energy debates
  source and centralisation are strongly correlated positions and
  the line tracks the political package. *Recommendation:* retain;
  minor.

## nouscapades — 55 topics, meter "conviction"

**Verdict:** clean. Derivation 385/385, intensity, counts, keys,
shapes all clean; hovertips complete. Lines are genuine spectra
(selfhood, goal size, nested selves are the skin's home ground and
they are built correctly).

Judgment findings:

- **xno0040 Large Language Models** — *Incoherence:* line poles
  [Stochastic Parrots | Proto-Cognitive World Models | Glimmers of
  Moral Patiency]: the third pole changes the subject from
  capability to moral status — a model could be a proto-cognitive
  world model *and* merit no moral patiency, or the reverse.
  *Strongest defense:* the poles order by how much is being claimed
  for the system, and "moral patiency" is the maximal claim.
  *Recommendation:* in any revision, split the moral-patiency claim
  into its own topic; the capability line's honest third pole is
  already covered by `xno0052`–`xno0054`'s territory.
- **xno0002 / xno0046** — two topics share the name "The cognitive
  light cone" with different questions (reach in space/time;
  continuity of selves). *Defense:* the second is a deliberate
  return to the concept at a deeper level. *Recommendation:*
  rename one for findability; cosmetic.

## philoscapades — 29 topics, meter "position"

**Verdict:** mechanically clean (derivation 227/227; counts, keys,
intensity clean). One hovertip shell and one widget-name one-off.

Mechanical: **`xph0015` The Epistemological Octad is a partial
hovertip with all eight pole texts missing** (catalogue) — the
topic's About shows the issue line and no definitions, on the
skin's flagship topic. `xph0022` uses the one-off widget name
`puck`. Two topics are missing from some samples' ratings (counts
still reconcile).

Judgment findings: none strong. The diamonds and radars are
affinity profiles over rival schools, which is the correct geometry
for positions that blend; the lines (`xph0027` Scientific realism,
`xph0025` Causation, `xph0026` Personal identity) have defensible
middles.

## poliscapades — 110 topics, meter "conviction"

**Verdict:** the policy lines are the family's most disciplined —
nearly every one is a genuine more/less spectrum with a real
middle. One topic is the audit's clearest stored-data problem.

Mechanical: counts and keys clean except the topic below. **1
intensity deviation** (The Revolutionary Socialist, `xpo0004`,
receptivity) and **1 derivation deviation** (Libertarian Party
platform, `xpo0023`, ±1 class). `xpo0012` Civilizational Resilience
is a partial hovertip with all seven pole texts missing
(catalogue).

Judgment findings:

- **xpo0053 Electoral Systems — GATE-LEVEL.** *Incoherence:* the
  trilinear line's poles are [Abolish the College | Proportional
  Representation | Keep the Electoral College]: abolishing the
  Electoral College and adopting proportional representation are
  answers to *different questions* (whether to keep the College;
  how to allocate representation), and a holder can want both, or
  abolition with winner-take-all states, or the College with PR
  nowhere. The line forces them onto one axis. Compounding it,
  **10 samples — the 2000–2020 Democratic platforms, the 2000–2008
  Republican platforms, and the Libertarian Party platform (2000) —
  store only the `keep-the-electoral-college` pole** (typically a
  negative value, e.g. −55) with the other two poles absent from
  both advocacy and receptivity: their opposition to keeping is
  recorded, but which alternative they favour is nowhere in the
  data. *Strongest defense:* in US debate the three labels name
  the three recognised camps, and the partial samples are older
  platforms whose positions were recorded before the topic gained
  its other poles. *Recommendation:* owner decision — split into
  two topics (the College: keep/reform/abolish; representation:
  winner-take-all/proportional) or retain the camp line and
  complete the 10 partial ratings. Until then, any downstream use
  must treat the missing poles as unrated, never as zero.
- **xpo0025 Inflation** — *Incoherence:* [Act to bring prices down
  | Guard the currency, hands off prices | Leave prices to the
  market] — the middle and end poles are both hands-off, differing
  only in rationale. *Defense:* the rationale (sound money vs
  market freedom) is a real partisan distinction. *Recommendation:*
  retain; minor.

## praxicapades — 75 topics, meter "practice"

**Verdict:** same profile as Matter — derivation-perfect content,
systematically stale counts. Its method lines (hybrids in the
middle, by construction) are the family standard done right.

Mechanical: **all 13 samples' `count` fields are wrong by exactly
3** (count 69 with 72 ratings; count 72 with 75). Derivation
895/895 exact; intensity clean; keys resolve. `xpr0027` is a
`star-radar` with 6 poles (widget-name class). Hovertips: no gaps.

Judgment findings: none strong. `xpr0002` Predictability
[Deterministic | Laws with noise | Stochastic] and its siblings
are true spectra.

## quantacapades — 70 topics, meter "understanding"

**Verdict:** derivation-perfect; the intensity problem at topic
scale, and the family's hovertip format debt.

Mechanical: **40 intensity deviations** — `xqa0065` (Toy Models vs.
Realistic Complexity) alone carries 22 (11 samples × both kinds);
`xqa0024` carries 4; six further topics carry 2 each. Derivation
985/985 exact; counts/keys clean. Two `star-radar` topics carry 6
poles (`xqa0001` Interpretations, `xqa0006` Quantum Gravity
Crossroads). **44 topics carry string-form hovertips the app
cannot read** (catalogue) — their pole definitions never display.

Judgment findings:

- **xqa0008 Supersymmetry (SUSY) Stance** — *Incoherence:* line
  order [Beautiful Failed Hypothesis | Realized Only at High /
  Planck Scales | Still Essential Symmetry] is not monotonic in
  credence: "realized only at high scales" is a *weaker* claim than
  "still essential," but "beautiful failed hypothesis" is weaker
  still — the scale runs dead → deferred → essential, which is
  defensible as rising commitment. *Defense:* as just stated.
  *Recommendation:* retain; the weakest flag in this report.
- The string-form hovertips (44) are a format conversion, not
  authoring: the text exists and is invisible. Same for Simul.

## sexcapades — 382 topics, meter "interest"

**Verdict:** the action map's core is sound — 267 give/receive
topics with 205 distinct label pairs, all present, none blank, none
self-identical; the verb/be-verb pattern (bind/be bound, humiliate/
be humiliated) is systematic, and the exceptions are genuine role
nouns (caregiver/baby) or perspective pairs (wears/admires) that
read correctly in context. The findings are declaration and
portability problems around that core.

Mechanical: counts reconcile for all 38 samples. **53 stored
ratings reference topic ids that do not exist in the portable skin
file**: 47 in the two real profiles (Adam, Eve) under legacy ids
(`t0008`, `t0032`, `t0102`, … — 31 distinct ids), and `t0270` in 6
archetype samples (Exhibitionist, Voyeur, Switch, Cuckold, and two
more). In the app these resolve through the legacy-id migration map
(`t0270` → `topic-exhibition-voyeurism`), so nothing is lost
in-app; but the portable file is not self-contained — any other
consumer of `sexcapades.json` sees dangling keys. **`t0430`
Exclusivity & Openness and `t0334` Edge Play are declared
`type: single` while carrying three poles each and being rated with
pole dicts by 33 and 18 samples respectively** — the declared type
contradicts the topic's own structure. Adam and Eve additionally
store `{give, receive}` dicts on 15 topics declared `single`
(17 ratings, e.g. Eve on `t0384` Gender Play, `t0259` Trust) —
real-profile data in the pair shape on single topics. Hovertips:
360 topics with none and 3 partial (catalogue), with the
catalogue's own caveat that Sex topics draw About text from the
app's legacy dataset in-app, so the gap is a portability gap more
than an in-app one.

Judgment findings:

- **t0430 / t0334 (declaration conflict)** — *Incoherence:* a
  consumer trusting `type` renders these as single sliders and
  discards the pole structure the samples actually rate.
  *Strongest defense:* `type` on Sex is a legacy field the app
  routes around via poles/widget presence. *Recommendation:*
  correct the two `type` fields at the next Sex data pass (a
  declaration fix; no rating changes).
- **t0415 Intimacy geometry** — *Incoherence:* diamond poles
  [Voyeur / Cuckold | Recreational Swinging | Hierarchical Poly |
  Relationship Anarchy] — the first pole is a kink dynamic, not a
  relationship *shape* like the other three. *Defense:* for the
  population this map serves, a cuckold dynamic is a lived
  structure, not an act. *Recommendation:* retain; minor.

## simulcapades — 80 topics, meter "stance"

**Verdict:** derivation-perfect; one topic carries the intensity
problem; the hovertip format debt matches Quanta's.

Mechanical: **36 intensity deviations** — `xsi0074` (Flagship
Community Codes vs. Bespoke Research Scripts) carries 28 (14
samples × both kinds); four topics carry 2 each. Derivation
1232/1232 exact; counts/keys/shapes clean. **44 string-form
hovertips** the app cannot read (catalogue).

Judgment findings: none strong. The lines are method spectra with
real middles (compromise poles are this skin's house style, e.g.
`xsi0043` Resolution-Ensemble Compromise), and the two-pole topics
are genuine paradigm contests.

## techcapades — 40 topics, meter "stance"

**Verdict:** near-clean; one derivation deviation (The Open-Source
Commons Builder, `xte0026`, ±1 class); counts, keys, intensity
clean; hovertips complete.

Judgment findings:

- **xte0037 Government backdoors** — *Incoherence:* line poles
  [Threat to the commons | Safety tool | Technically impossible to
  do safely]: the third pole is a *technical claim*, and it aligns
  with the first pole's side — the line's ends are not opposites.
  *Strongest defense:* the three poles are the three public
  arguments, ordered by how the debate usually escalates.
  *Recommendation:* re-pole in any revision as a true spectrum
  (No backdoors | Exceptional access with warrants | Broad lawful
  access); until then the topic measures which argument a rater
  reaches for, not where they stand.
- **xte0034 Energy and climate cost of compute** — *Incoherence:*
  the question offers three framings (a safety problem, a justice
  problem, or the price of progress) and the line treats the
  dismissal as a degree of the other two. *Defense:* "price worth
  paying" is the pro-compute pole and the scale reads as concern
  descending. *Recommendation:* retain; minor.

## theoricapades — 74 topics, meter "position"

**Verdict:** derivation-perfect (1236/1236); small intensity
cluster; two qualified-pole orderings.

Mechanical: **6 intensity deviations** (`xth0005`, `xth0018`,
`xth0009` — one sample each, both kinds). `xth0001` Foundations of
Mathematics is a `star-radar` with 6 poles. Counts/keys clean.
Hovertips: no gaps.

Judgment findings:

- **xth0032 Can mathematics be revised? / xth0034 One true
  mathematics or many?** — *Incoherence:* both place the qualified
  position last ([Revisable | Not revisable | Revisable in form,
  not structure]; [One true mathematics | Many mathematics | One
  structure, many presentations]) — the qualified-pole-at-the-end
  pattern, twice in one skin. *Defense:* in both cases the third
  pole is the historically sophisticated position (structuralism),
  placed as a climax rather than a midpoint. *Recommendation:*
  note only (line geometry).

## vocapades — 34 topics, meter "inclination"

**Verdict:** mechanically perfect (derivation 238/238; counts,
keys, intensity clean; hovertips complete). Two line orderings to
note.

Judgment findings:

- **xvo0030 Sacrifice for the mission** — *Incoherence:* [Required
  | Wasteful | Bounded] — the scale is scrambled: "bounded" is the
  middle position and sits at the end; "wasteful" (a rejection of
  sacrifice) sits in the middle. *Defense:* the order could read
  as descending endorsement — required, wasteful, bounded — but
  "bounded" endorses more than "wasteful" rejects, so the descent
  is not monotonic. *Recommendation:* note only (line geometry);
  the clearest pole-order case in this skin.
- **xvo0006 Breadth** — *Incoherence:* [Polymath / Generalist |
  Unformed | Deep Specialist] — "unformed" is an absence of
  formation, not a midpoint between breadth and depth. *Defense:*
  early-career raters need the "not yet either" position.
  *Recommendation:* note only; the pole functions as the topic's
  unrated-made-visible, and downstream readers should treat it
  that way.

---

## Cross-skin summary

**Clean skins** (no mechanical defect beyond the ±1 derivation
class, no strong judgment flag): Nous, Voca, Flex, Lingua, Bio,
Tech. Their designs survive the audit; the notes attached to them
are readings, not repairs.

**Skins with correctable mechanical defects:** Aesth, Chem, Dharma,
Experi, Fores, Quanta, Simul, Theori (intensity and/or widget-name
items — derived fields and labels, no authored rating values);
Matter and Praxi (sample count fields); Dance (one missing
question); Fast (line-encoding split); Fores again (monopole
encoding mix, one type/widget contradiction).

**Gate-level problems** (stored data or declarations that misstate
what a holder's position *is*):

1. **Polis `xpo0053`** — a conflated line plus 10 platform samples
   whose alternative preference is absent from the data.
2. **The 153 intensity values** — wherever downstream code reads
   stored intensity on a tie, it reports the positive pole as the
   holder's strongest when the declared-order convention says the
   first-declared pole. Same defect class as the SageCapades gate
   item; correctable mechanically without touching any authored
   value.
3. **Sex `t0430`/`t0334` type declarations** — the largest skin's
   two mis-declared topics will mislead any consumer that trusts
   the `type` field.

**Decision points for the owner:**

1. Correct the 153 stored intensity values to the declared-order
   convention (all skins, one mechanical pass; no authored values
   change)? — the same ruling already made for Sage and Quest.
2. The 27 ±1 derivation deviations: regenerate receptivity exactly,
   or accept as generation rounding noise?
3. Polis `xpo0053`: split into two topics, or retain the camp line
   and complete the 10 partial platform ratings?
4. Matter/Praxi: regenerate the 29 stale `count` fields?
5. Sex: correct the `t0430`/`t0334` `type` fields; and should the
   portable file gain topics for the 32 legacy ids so it is
   self-contained, or is app-map resolution sufficient?
6. Fast/Fores: name one canonical stored encoding for line topics
   and for single-pole stance topics, and normalise at the bridge?
7. Flex: rule whether the non-use third pole is the skin's intended
   construct (engagement) — if yes, the geometry stands as designed.
8. The qualified-pole-at-the-end lines (11 topics across 9 skins):
   leave the orders (stored line geometry makes reorders unsafe),
   convert selected topics to triangles in a future revision, or
   accept the climax reading? No bare reorders, per the Quest
   implementation lesson.
9. Widget vocabulary: normalise `star-radar` pole counts and
   Lingua's legacy widget names at the bridge, or confirm the app
   treats them as aliases of the standard forms?
