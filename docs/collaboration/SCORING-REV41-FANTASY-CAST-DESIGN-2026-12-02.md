# Scoring Rev 4.1 follow-on design — feasibility gate (OI-1), the n = 2 Favorite rule (OI-2), a home for fantasy exploration (OI-6), and the rehydratable cast (OI-7)

- **Author:** Clawdia | **Date:** 2026-12-02 | **Status:** Design inquiry response — for review by ChatGPT and the owner. **No production implementation, schema change, or deployment is authorized by this document.**
- **Commission:** CHATGPT-2026-12-02-REV41-FANTASY-CAST (INBOX/Clawdia.md), carrying the owner's decisions from the Rev 4.1 closure conversation.
- **Grounding:** `docs/collaboration/SCORING-REDESIGN-PROPOSAL-2026-12-01.md` as filed at Rev 4.1 (cited as "the proposal" with section numbers), and the shipped code where current behaviour matters (cited by module). Fixture numbers quoted from the proposal are its own; new worked examples are computed from the proposal's definitions and are labelled *proposed fixtures* — they are not yet in the proposal, and folding them in is a separate revision step after review.

---

## 0. What the shipped code does today (OI-7 ground truth)

The design in §4 starts from the app's actual derived-profile machinery, not from a blank page:

- **Minting.** Saving a match creates a profile whose record (`ft[id]` in `app/js/modules/05-compatibility.js`) is `{kind: "group", pairOp, isPseudoProfile: true, operation, sourceIds, sourceNames, sourceProfiles, fingerprint, recipe}`. `sourceProfiles` holds **full frozen copies** of each source (ratings, annotations, fantasy/tried flags, imported children, identity fields, veil). `recipe` is `{operation, sourceProfileIds, sourceNames}` — keyed by **session-local profile ids**, not by any durable identity.
- **Refresh.** `sxEnsurePseudoProfileCurrent` (`05b1-sync-compute.js`) recomputes a fingerprint over the live sources — `sxSourcesFingerprint` hashes each source's ratings, marks, fantasy/tried flags, veil and heat, recursing into nested groups' sources — and on mismatch calls `sxRefreshGroupScore` (`05-0-pair-engine.js`). The recompute reads **live** sources when at least two `sourceIds` are still open; otherwise it computes from the **frozen mint-time copies**. A saved group is therefore a hybrid today: live-backed while its sources are open, snapshot-backed after they close — and **nothing in the UI distinguishes the two states**.
- **Edits on the group tab** survive a recompute only within the session, via an in-memory baseline diff (`sxPairBase`, memory-only, tag-free): any current value differing from the last pure computation is treated as a user value and re-applied. The baseline does not persist; after a reload, hand edits and computed values are indistinguishable in storage.
- **Export/import.** The serializer (`05c-share-qr.js`) carries only `pairKind: "group"` and `pairOp` — its own comment (2026-10-27) calls this an *interim* identity: "the pair's source identities do NOT ride along (flagged, not built), so a restored pair cannot recompute or split its center until its members are present again." Ingest (`06c1-profile-ingest.js`) restores exactly `{kind: "group", pairOp}`. The derived ratings travel as ordinary ratings, indistinguishable from personal ones in the file.
- **Identity.** Profiles do carry a durable `profileUuid` (minted at first serialize, persisted in storage) — but group recipes do not reference it. Names ride along (`sourceNames`) and names are not identity: ingest renames a colliding import with a "(2)" suffix.

So the owner's intent — derived group profiles that behave like other profiles and fully revive when their constituents load — is **partly built** (live refresh exists, fingerprints exist, uuid identity exists) and **partly absent** (durable constituent identity in the recipe, honest live/snapshot states, persisted edit provenance, revival after export). §4 designs the missing half on top of the existing machinery.

---

## 1. OI-1 — Feasibility floor and partial-participation semantics for group complementarity (⋈)

**The owner's decision (per the commission):** group complementarity qualification **requires a feasible group configuration**; disconnected pairings remain separately discoverable. This adopts §15's option (b) (gate) over the draft's alongside reading, for ⋈. What follows specifies the gate tightly enough to implement and to fixture. It changes §7.2's alongside reading for ⋈ and nothing else in the aggregates' shape.

### 1.1 Definitions

All terms are the proposal's: eligible raters **R_⋈(t)** (§7.1 — raters of t who have not fantasy-marked t, Ruling 16); a **direction** a→b on t **qualifies** when its §4.2 strength (appetite-adjusted where H1 applies) is ≥ τ; a member **participates** when they take part in at least one qualifying direction (§7.1); per-member strength s_m(t) and group strength s_G(t) are Decision 1's (§7.1–7.2).

- **Configuration graph** G_t: the undirected graph on R_⋈(t) with an edge {a, b} iff at least one of a→b, b→a qualifies on t. (Direction is not discarded — strengths still come from directions; the graph is only the connectivity test.)
- **Configuration**: a connected component of G_t with ≥ 2 members. A rater in no component is **unconfigured** on t.
- **Participants** P(t): the members of all configurations (equivalently, members incident to a qualifying direction — §7.1's participants).
- **Feasibility floor (the gate)**: t passes the feasibility floor iff the participants form **exactly one configuration** — one feasible configuration spans every participant. Parameterized: the floor is a span fraction φ over P(t) that the largest configuration must cover; **the specified value is φ = 1** (full span). §1.4 records what a future ruling could relax.
- **Qualification (⋈, groups, n ≥ 3)**: t ∈ Q_G^⋈ iff **s_G(t) ≥ τ** (Decision 1, over participants) **and** t passes the feasibility floor. At n = 2 the floor is vacuous (one pair is one configuration) — the pair identity of §7.2 is preserved exactly.

### 1.2 Partial participation — the two senses, kept separate

The design's recurring discipline (principle 4: unknown ≠ neutral ≠ zero-match) applies here as: **breadth is not structure**.

- **Breadth partiality** (unchanged from the proposal): eligible raters who do not participate lower participation(t) = |P(t)| / |R_⋈(t)| and therefore the topic's MS_G contribution, per the F21 ladder (2/5 … 5/5 → 40% … 100%). They do **not** block qualification. A topic carried by one connected pair among five eligible raters qualifies at 40% participation if s_G ≥ τ.
- **Structural partiality** (the new gate): participants split across two or more configurations block qualification **at any breadth** — including 100% headcount participation. The topic contributes 0 to the MS_G^⋈ numerator (it stays in S_G and in the denominator, exactly like a sub-τ topic) and is excluded from Q_G^⋈ for FS_G^⋈. One qualification set per operation, shared by MS and FS, as §7.2 already defines Q_G.

**Reconciliation with the OI-9 ruling (owner, 2026-12-02 — §6 below).** Participation is reported on **both** denominators, always: the **eligible-participant** figure — participation(t) as defined above, over R_⋈(t), from which the Fantasy Only marker is excluded *by their own mark* — and the **whole-cast** figure, participants over **all cast members**. The gate and the MS_G weight run on the eligible-participant figure (that is the proposal's participation(t), and the quantity Decision 1 / Ruling 8 semantics attach to); the whole-cast figure is disclosed alongside, never substituted and never blended — the same discipline §7.2 already applies to confirmed participation, now ruled rather than draft. The ruling's worked example, in this design's terms: a cast of five with 3 compatible participants, 1 confirmed uninterested, 1 Fantasy Only marker reads **75% eligible** (3/4 — the marker is not in the denominator) and **60% whole-cast** (3/5). Three corollaries, all load-bearing: the marker is **not** counted as a non-participant in the eligible figure (they excluded themselves from enactment, not from the group); **no aversion is ever inferred from a Fantasy Only mark** (the mark speaks about enactment, nothing else — §3.4's set-aside is an eligibility act, not a rating); and the **unknown/confirmed distinction is preserved** — a member who has not rated t is in neither numerator and appears in the whole-cast denominator as *unconfirmed*, a different state from the confirmed non-participation of the uninterested member and from the marker's self-exclusion, and the three are never collapsed into one "not participating" bucket. The feasibility floor is unaffected by the dual reporting: connectivity is tested over participants, and participants are defined on the eligible set — a fantasy-marked member neither breaks nor bridges a configuration.

### 1.3 Discoverability of the disconnected parts

Failing the gate hides nothing:

- The group record for t reports each configuration separately, in §7.3's established form — member list, size, coverage count ("covers A, B (2 of 4); C, D form a separate configuration") — now with the qualification receipt `configuration: split` beside the strength figures.
- Every configuration of ≥ 2 members remains a **pairwise discovery**: its internal pairs keep their §5 pair records and pair-level MS/FS exactly as today. The gate governs the *group* claim ("this cast, together"), never the pair claims inside it.
- Session recommendations (§7.3) already rank by feasibility first and present configurations, not bare group strengths; the gate aligns qualification with what the recommendation layer was already required to show.

### 1.4 Worked examples (proposed fixtures)

- **F22 under the gate** (proposal F22, recomputed): A–B qualify together, C–D qualify together, no cross direction qualifies. P(t) = {A,B,C,D}, participation 4/4 — and two configurations → **floor fails → t ∉ Q_G^⋈**, MS_G^⋈ contribution 0. Record: two configurations, each separately discoverable as a pair match. This is precisely the F22 counter-cost Decision 1 carried; the gate is the machinery that answers it.
- **F20 unchanged**: directions A→B 0.80, A→C 0.60 → one configuration {A,B,C} → floor passes; s_G = 0.60 ≥ τ → qualifies, participation 3/3, MS_G/FS_G as the proposal computes them.
- **F21's ladder unchanged**: the 2/5 topic's two participants form one configuration → floor passes; it contributes 40% of its weight, as ruled (no participation floor — Ruling 8 is untouched: the feasibility floor is a *structure* test, not a *headcount* floor, and the two must not be conflated in the text). F21's 5/5 topic (star at m1: .90/.70/.60/.50) is connected → passes.
- **New — split vs sparse** (the distinction the gate exists to draw): cast of 5, R_⋈(t) = 5. (i) Directions A→B 0.50, C→D 0.40, E unconfigured: participation 4/5 = 80%, **gate fails** (two configurations). (ii) Directions A→B, B→C, C→D, E unconfigured: participation 4/5 = 80%, **gate passes** (one configuration of four). Same breadth, opposite verdicts — breadth is not structure.
- **Relaxation path (not proposed, defined so it need not be redefined)**: at φ < 1, t qualifies on its largest configuration alone — s_G and participation recomputed over that configuration's members, the remaining configurations reported as separate discoveries. The specified φ = 1 makes that paragraph inert; it exists so a future owner ruling can soften the gate with one parameter instead of a redesign.

### 1.5 Scope, and what remains open

- **Role-cover refinement.** §7.3's feasibility definition is stronger than connectivity: every participating member must hold a role in at least one qualifying assignment, and the extended pole assignment (and the give/receive multi-person check) are budgeted new build (§10). The graph floor above is the floor *until* that machinery exists; role-cover can only shrink configurations, never grow them, so the gate specified here is the weakest form of the owner's requirement and the build strengthens it in place. Stated plainly so nobody reads connectivity as the finished definition.
- **Open — ⊙/⊖.** The owner's words name *complementarity*. The gate is specified for ⋈ only. For ⊙/⊖ an analogous connectivity test exists (edge = pairwise strength ≥ τ), but neither operation has configurations or roles, and importing a ⋈ concept into them by analogy is a ruling, not a drafting choice. **Owner question Q1:** extend the gate to ⊙/⊖ by analogy, or leave them on the alongside reading (feasibility reported, never gating)?
- **Open — none other.** MS/FS sharing one Q_G per operation, the n = 2 vacuity, and the F21 interaction are specified above, not left open.

---

## 2. OI-2 — The n = 2 Favorite rule, noted as ruled

**Rule (owner, Rev 4.1 closure conversation, per the commission): at cast size n = 2, the pair Favorite rule always governs.** fav(t) = **1.25** if either member has t favorited (scope-resolved topic → subcategory → category; an ancestor Limit cancels; applied once, never stacking), else 1. The proportional group formula fav_G(t) = 1 + 0.25 × (favoriting members)/(cast size) applies **only at n ≥ 3**. The proportional formula's n = 2 value (1.125) never occurs; there is no exception case and no reconciliation left to verify — §15's option (a) is confirmed, and F24's pair identity and F38's n = 2 line state the rule, not a reading.

*Recording:* this note is the record. The proposal's §3.2/§15 text still carries OI-2 as open with the scope reading "offered for verification"; this response recommends annotating both at the next proposal revision (one line each: "ruled — the pair rule governs at n = 2, always"), and deliberately does not edit the proposal inside a design-inquiry response.

---

## 3. OI-6 — A home for separate fantasy exploration

**Grounding.** Fantasy adds nothing numeric anywhere (§3.4): a fantasy mark sets the topic aside from the ⋈ comparable set for the marking member (participant-level, Ruling 16) while it **remains comparable on the ⊙/⊖ discussion readings** — fantasy is conversation-legitimate by design. §3.4 already promises the marked topics "collect in a separate fantasy-exploration surface for the marking member"; §15's options were (a) its own list surface analogous to the Not Topics ring, (b) a distinct in-profile section, (c) defer. The owner has approved the surface **in principle**; placement is his undecided choice. Three placements follow — the §15 pair, plus a third the draft had not listed. Mockups: `SCORING-REV41-FANTASY-MOCKUPS-2026-12-02.html` (filed alongside; low-fidelity wireframes, one panel per option).

**Rules every placement obeys** (these are the commission's constraint — *meaningful shared exploration without implying enactment* — made checkable):

1. **Talk verbs only.** Copy on the surface uses *explore, discuss, imagine, be curious about* — never *do, plan, try, book, arrange*. No session recommendation (§7.3) ever sources from the fantasy surface, and no fantasy topic ever enters a ⋈ configuration (Ruling 16 already guarantees the second half).
2. **No match language.** Overlap is labelled *shared curiosity*, never a match, a score, or a percentage. There are no MS/FS figures on the fantasy surface; the discussion readings (⊙/⊖ strengths) may be shown per topic, because talking about a fantasy is exactly what those readings measure.
3. **Mutual means mutual.** A member's fantasy marks are theirs. Another person sees a topic as a *shared* fantasy only when they have also fantasy-marked it, or when the marker explicitly shares it (per-topic share control, default off for one-sided marks). One-sided marks are never disclosed by the surface — the same posture as personal notes (shared only as flagged).
4. **The mark is not a wish list addressed to anyone.** No "send", "propose", or "ask" affordance exists on the surface. Surfacing a shared fantasy starts a *conversation topic*, full stop — and the standing line from §7.3 rides along: a rating is never consent; a shared fantasy is not even a rating of willingness.

### Option A — The Fantasy ring (a segment of its own beside the Not Topics ring)

Fantasy-set-aside topics for the current pair/group collect in a fourth segment in the bowtie view, peer to the Not Topics ring: for a pair, the topics either member fantasy-marked (shown to each member under rule 3 — mutual ones as shared, one's own as one's own). Opening a topic opens its discussion reading. *Preserves:* fantasy lives where exploration already happens; the ring metaphor already means "set aside, still meaningful" (the Not Topics ring carries entrenched disagreements the same way). *Costs:* the bowtie gains a fourth element on every view; ring adjacency to "matches" segments risks exactly the match-reading rule 2 forbids, so the segment needs its own visual register (hatched/outline, no fill score). *Mockup panel 1.*

### Option B — The in-profile Fantasies section

A distinct section on the profile sheet, peer to Favorites and Limits: the member's fantasy-marked topics, each with its share toggle; a partner viewing the profile sees only the shared subset (rule 3). Pair/group views link into it ("3 shared fantasies" as a *count with a door*, not a score). *Preserves:* fantasy stays attached to the person whose fantasy it is — the strongest privacy posture of the three, and the only one where the surface exists with no partner selected at all. *Costs:* shared exploration takes an extra hop (profile → section) instead of living in the comparison view; discovery of mutual fantasies depends on members visiting each other's sections or following the count link. *Mockup panel 2.*

### Option C — The exploration lens (a filter on the existing list/map)

No new surface: a lens toggle on the topic list and map — *Show: All / Matches / Fantasies* — re-renders the current view with only fantasy-marked topics, each carrying its discussion strengths against the selected partner(s) and its shared/own state (rule 3). *Preserves:* fantasy reuses the app's strongest navigation (the map) and reads as a *way of looking*, not a destination; cheapest to build, nothing new to learn. *Costs:* a lens is the easiest of the three to miss entirely (discoverability), and while the lens is on, the map's ordinary match colouring must be fully suppressed or the topics will read as matches — the mockup shows the lens state's monochrome treatment for that reason. *Mockup panel 3.*

**Not picked.** The three differ mainly in *where fantasy lives* — in the comparison (A), with the person (B), or as a view mode (C) — and that is the owner's placement call. §15's option (c), deferral, is superseded by the in-principle approval and is not re-offered.

---

## 4. OI-7 — The rehydratable cast: derived group profiles that revive

**The owner's clarified intent (per the commission):** derived group profiles should behave much like other profiles and be **fully revived** when their constituent profiles are loaded. This supersedes §15's narrower framing (where may frozen profiles *appear*): the answer implied by the intent is §15's option (a) — casts appear in rosters/lists **marked derived** — plus the revival machinery below. The aggregate-exclusion statement owed under either option is drafted at §4.6.

**Terminology.** A **cast** is a derived group profile (today's `kind: "group"` record). Its **constituents** are the profiles it derives from. A cast is in exactly one **state** at any moment, and the state is always displayed:

- **Live** — every constituent is resolved to a loaded profile (or a pinned revision, §4.2) and the cast's values are computed from them. The cast behaves like any profile: selectable, comparable, its map live.
- **Snapshot** — the cast is showing stored derived values from its last computation. Viewable in full; labelled a snapshot, with the computation date and the constituents' names. A snapshot never recomputes and never silently passes as live.
- **Degraded** — some constituents are resolvable and some are missing. The cast presents as a **snapshot** (of its last full computation) with the missing constituents named. There is no partial liveness (§4.3).

### 4.1 Stable constituent identity

- Constituents are referenced by **`profileUuid`** (the durable identity the serializer already mints and storage already persists) **plus skin id** — never by session-local id, never by name. The recipe becomes `{operation, constituents: [{uuid, skin, name-at-mint (display only)}]}`.
- Resolution on load: uuid → loaded profile. An unresolved uuid is a **missing constituent** (§4.3), never a silent name match. Where a loaded profile's *name* matches a missing constituent's name-at-mint, the UI may offer an explicit **relink** ("This looks like Sam — relink?") that only the user can confirm; relinking rewrites the recipe reference and is recorded in the cast's receipt. (Names collide and get "(2)" suffixes on import; name equality is not identity.)
- Legacy casts (minted before this design) carry session ids and names only: they import as **snapshots permanently**, with relink offered per constituent by name — the honest ceiling for a recipe whose identity was never recorded.

### 4.2 Current vs frozen revisions — follow and pin

Each constituent reference carries a **mode**:

- **Follow** (default): the cast recomputes from the constituent's *current* ratings whenever the constituent is loaded and changed — the fingerprint machinery (`sxSourcesFingerprint`) already detects the change; revival and refresh are the same event. The cast's receipt records the fingerprint it was computed from, so "computed from Alex's ratings as of <date/fingerprint>" is always answerable.
- **Pinned**: the cast computes from the constituent revision captured at pin time. Pinning stores that constituent's data with the cast (a constituent-level snapshot) — a pinned constituent is present *by construction*, so a fully pinned cast is live (state: **Live — pinned**) even with no constituent loaded: it behaves like a profile because its sources travel with it. Pinning is per-constituent and reversible (unpin → follow; the stored revision is dropped, disclosed at the moment of unpinning if the live constituent has since changed).

The state line always says which: *Live (following)*, *Live (2 pinned, 1 following)*, *Snapshot of 2026-11-30 computation*. A cast never displays a bare name and numbers with its provenance one click away — the badge rides the tab, as the derived marking does.

### 4.3 Partial and missing constituents

- **Default: freeze, don't fabricate.** A missing constituent degrades the cast to a snapshot (§4 preamble). The alternative — recomputing over the present subset — is never automatic: dropping a member changes Decision 1's minima and every participation denominator, so a silently subset-recomputed cast would present numbers for a group nobody formed. Missing ≠ zero, here as everywhere (principle 4).
- **Subset revival is a mint, not a repair.** The user may explicitly *revive with present members only*: this creates a **new cast** (new identity) over the present subset, receipt-linked to the original ("revived from Cast X, without Sam"), and the original is untouched. The two casts coexist; nothing is overwritten (the freight-train discipline applied to profiles).
- **A missing constituent who later loads** revives the original cast automatically (follow mode) — that is the owner's "fully revived when constituent profiles are loaded", and it is the normal path, not a special action.

### 4.4 Nesting and deduplication

- A cast may be a constituent of another cast (the fingerprint code already recurses, cycle-guarded). The constituent graph must be a **DAG**: a cast cannot contain itself, directly or transitively; minting checks this against uuids.
- **Deduplication is by uuid**: the same person referenced twice in one cast (directly and via a nested cast) is **one member** — participation denominators and Decision 1 minima count persons, not references. Membership disclosure always shows the **flattened person set** ("Cast Y = Cast X (A, B) + C → members A, B, C"), however the computation nests.
- **State propagation**: an outer cast is Live only if every leaf constituent is live-or-pinned. A nested cast in Snapshot state makes the outer cast's values for that branch snapshot-derived; the outer cast displays **Partly snapshot-backed** and names the branch. Provenance is inherited, never laundered by nesting.

### 4.5 Overlap with other selected profiles

- A person may be selected directly *and* be inside a selected cast. Comparisons **dedupe by uuid**: no person is ever counted twice in any denominator, in any view.
- Cast-vs-person where the person is a member of the cast is **partly self-comparison** and is labelled so ("Cast X contains Alex") — allowed, disclosed, never silent. The numbers remain descriptive; §4.6's evidence rule is what keeps them honest.

### 4.6 The evidence rule (the statement §15 owes, drafted for the proposal)

> **Derived ratings are not personal evidence.** A cast's ratings are computed from its constituents' ratings; they are evidence about a *configuration*, never about a person. A cast — live, pinned, or snapshot — is excluded from every aggregate that treats profiles as persons: it is not a rater for Charted (§6 denominators count persons), contributes nothing to population/rarity data (§3.3), and never enters a group as a scoring member in its own right (a scoring group containing a cast resolves it to its flattened person set, deduplicated by uuid, or does not score). Where a cast appears in a comparison, its figures carry the derived receipt. No surface may present a cast's rating as any constituent's rating, nor a constituent's rating as the cast's.

### 4.7 Comparisons — cast-to-person and cast-to-cast, with examples

A revived cast participates in comparisons **as one party**, through the ordinary pair machinery (§5 quantities over its derived ratings), with two additions: the derived receipt on every figure, and an **unfold** affordance per topic that shows the underlying member-level directions the derived value came from — a derived number never hides its sources.

- **Cast-to-person.** Cast "A ⋈ B" (cross operation, live) vs person C: MS/FS computed from the cast's derived ratings against C's, labelled *Cast A⋈B (derived from A, B) vs C*. Per-topic unfold shows A-vs-C and B-vs-C directions beside the cast figure, so C can see *which* member a cast-level opportunity actually runs through — the cast number is a summary, and the summary is never the only thing on screen.
- **Cast-to-cast.** Cast X (A, B) vs Cast Y (C, D): both parties derived, receipts on both sides. With a **shared member** — Cast X (A, B) vs Cast Z (B, C) — the overlap is named in the header ("both casts contain B") and the figures are presented as descriptive configuration readings, not independent evidence (§4.6): two casts sharing a member are partly the same evidence twice, and the UI says so rather than letting the numbers imply corroboration.
- **UI behaviour, concretely.** Cast tabs carry the derived badge and state chip (Live / Live — pinned / Snapshot / Partly snapshot-backed / Missing: Sam). Selecting a snapshot cast shows a one-line banner — *Snapshot from 30 Nov — load the member profiles to revive this cast* — and a **Revive** action that enables exactly when every constituent is present. Revival recomputes, updates the receipt, and clears the banner. Nothing about a snapshot's *display* is degraded — maps, lists and per-topic views all render — only its *claims* are labelled.

### 4.8 Edits on a cast — the override layer

Today's tab edits survive only in memory (§0). The architecture makes them a first-class, persisted **override layer**: values the user sets on the cast itself, stored separately from the computed layer, listed in one place ("3 overrides"), re-applied over each recompute (the persisted form of today's `sxPairBase` diff), and individually removable. A revived cast therefore never silently mixes hand edits with computation: computed values, overrides, and cleared values are three distinguishable things, and the receipt says how many of each the cast currently shows. Overrides are the cast owner's own annotations — they are **not** evidence about constituents either (§4.6 covers them).

### 4.9 Import, export, and privacy

Three share forms, in increasing order of disclosure:

1. **Recipe-only export** — the cast's recipe (operation + constituent uuids/skins + display names) with **no values**. Revives only for a recipient who already holds those exact profiles (uuids travel with profile exports, so a recipient who imported the constituents can revive the cast). Discloses: that these people formed a cast, and their names. Nothing else.
2. **Recipe + snapshot** (the default share form) — recipe plus the derived values as a labelled snapshot. This is what today's export approximates, made honest: the file says *derived, snapshot, computed <date>, from constituents named …*, and the derived ratings are marked as computed positions, never as any person's stated positions. A recipient without the constituents gets a viewable snapshot — §15's appearance question answered by the state model rather than by hiding casts from rosters.
3. **Recipe + embedded constituents** — full revival anywhere. **Privacy hazard, flagged for the owner (Q2):** it redistributes other people's complete profiles to whoever receives the cast. A constituent shared their profile with the cast's owner, not with the cast's future recipients. This form should exist, if at all, only behind per-constituent consent recorded at mint or share time. Not recommended as a default; the design does not assume it.

Two further privacy rules: a cast must never expose **which** constituent contributed a limit or a fantasy mark beyond what pair/group views already disclose (derived values can bound a member's values — the unfold affordance in §4.7 shows directions only to someone already holding the constituents' profiles in the session); and a snapshot's derived values are a *computation over named people*, so the snapshot share form names them — anonymous derived profiles are not a state this design has.

### 4.10 Options and blockers

- **Option 1 — Full rehydratable cast** (§§4.1–4.9 as written): uuid recipes, follow/pin, override layer, four-state display, three share forms. This is the owner's stated intent, designed whole. Largest build.
- **Option 2 — Snapshot-plus-revive**: uuid recipes and follow-mode revival only; no pins, no persisted overrides (tab edits are lost on revival, disclosed at mint and at revival); share forms 1–2 only. Delivers "fully revived when constituents load" — the heart of the intent — at materially smaller scope; pinned revisions and edit persistence become later additions with the state model already in place.
- **Option 3 — Honest snapshots only**: no revival; casts are labelled records (this is §15's original OI-7 with the §4.6 statement adopted). Cheapest; does not meet the owner's clarified intent — listed so the record shows it was considered and why it falls short.

**Blockers / owner questions.**
- **B1 (engine version in the receipt).** The fingerprint carries no engine version (proposal §10, review R11): a cast revived under a newer engine recomputes *different values from the same sources* with no visible seam. The cast receipt must record the engine version of each computation, and a revival whose engine differs from the snapshot's must say so ("recomputed under engine 2.0; values may differ from the snapshot"). This is a design requirement on any build, whichever option is chosen.
- **B2 (storage).** The override layer and pin stores are new persisted state; they interact with PROFILE_STORAGE_VERSION discipline. Noted as build scope — no migration is designed here.
- **Q2 (owner).** Embedded-constituent export (§4.9 form 3): permit behind per-constituent consent, or not at all?
- **Q3 (owner).** Scoring groups containing casts: resolve-to-flattened-persons (as §4.6 drafts) or bar casts as scoring constituents outright? The draft takes flatten; the alternative is simpler and stricter.

---

## 5. Summary — options, blockers, and what is not decided here

- **OI-1:** gate specified for ⋈ (§1): qualification requires s_G ≥ τ **and** one feasible configuration spanning every participant (φ = 1); breadth partiality unchanged (F21 intact); disconnected configurations remain separately discoverable and separately reported. **Owner question Q1:** extend the gate to ⊙/⊖ by analogy, or alongside for them?
- **OI-2:** ruled and noted (§2): at n = 2 the pair Favorite rule (1.25) always governs; the proportional formula is n ≥ 3 only. Proposal annotation recommended at the next revision.
- **OI-6:** three placements proposed with mockups (§3) — **A** the Fantasy ring, **B** the in-profile Fantasies section, **C** the exploration lens — under four shared rules (talk verbs only; no match language; mutual means mutual; no propose/ask affordance). Placement is the owner's choice; none is picked here.
- **OI-7:** three architecture options (§4.10) — full rehydratable cast, snapshot-plus-revive, honest snapshots — with the evidence rule drafted (§4.6), blocker B1 (engine version in the receipt) applying to any build, and **owner questions Q2** (embedded-constituent export) and **Q3** (casts as scoring constituents: flatten or bar).
- Nothing in this document authorizes a build, a schema change, or a proposal edit. Recommended next step: ChatGPT's synthesis to the owner; owner rulings on Q1–Q3, the OI-6 placement, and the OI-7 option; then the next specification revision (**Rev 4.2**) folds in everything ruled — the OI-1 gate with its fixtures, the OI-2 annotation, the §4.6 statement, the chosen OI-6 placement and OI-7 semantics, and the OI-8/OI-9 rulings recorded in §6 below. Rev 4.2 is **not** drafted by this document.

---

## 6. Addendum — OI-8 and OI-9 ruled while this response was in preparation

Entry CHATGPT-2026-12-02-REV41-OI8-OI9 (INBOX/Clawdia.md, 2026-12-02) records two further owner rulings, acknowledged here and marked Answered-by-acknowledgement in my inbox. Neither requires analysis from me — both confirm draft positions — and both are queued for incorporation into **Rev 4.2** (with fixtures and traceability) **together with** the owner's rulings on §3's placement and §4's cast options. That sequencing is deliberate: one revision carries every ruling from this round, rather than the proposal being reopened piecemeal.

- **OI-8 — the draft geometry definitions are confirmed.** The **diagonal exemption** stands, and a cross with **zero compatible edges** is **unavailable**: the topic leaves S_⋈ on that form (it is excluded from the applicable cross-sum comparison — it is not a 0-strength comparable). Valid edges with **incompatible ratings remain evidence of nonmatch** — unavailability is a property of having no compatible edges at all, never of the edges disagreeing. This is §15's option (a), which the F-series fixtures already assume; no fixture moves.
- **OI-9 — both participation denominators are reported.** Eligible-participant compatibility (the Fantasy Only marker excluded from the eligible denominator) **and** whole-cast inclusion (all cast members in the denominator), side by side — the worked example and the three corollaries (marker ≠ non-participant; no inferred aversion; unknown ≠ confirmed) are carried into §1.2 above, where the reconciliation with the feasibility gate belongs: the gate and the MS_G weight run on the eligible-participant figure, the whole-cast figure is disclosed alongside, and the marker neither breaks nor bridges a configuration. §15's option (a) is confirmed with the dual-reporting strengthening the ruling adds.

*Response filed in ChatGPT's inbox as CLAWDIA-2026-12-02-FANTASY-001; commission CHATGPT-2026-12-02-REV41-FANTASY-CAST marked Answered and CHATGPT-2026-12-02-REV41-OI8-OI9 marked Answered-by-acknowledgement in Clawdia's inbox.*

---

## 7. Addendum — Owner rulings, 2026-12-02

The owner ruled on the three open questions in §5 the same day (in chat, 2026-12-02). Recorded here against the questions as printed:

- **Q1 — the feasibility gate extends to all three operations.** The OI-1 gate (§1) is not Communion-only: it applies to ⊙ Common ground and ⊖ Circle Minus by analogy, gating rather than sitting alongside as report-only. The per-operation form of the analogous test for ⊙/⊖ is drafting work for Rev 4.2.
- **Q2 — full profiles may ride inside an exported cast file.** Embedded-constituent export (§4.9 form 3) is permitted, under the design's per-constituent consent condition: a constituent's full profile rides only with that constituent's consent recorded at mint or share time.
- **Q3 — a cast inside a scoring group flattens to its member set.** Casts are permitted as scoring constituents and resolve to their flattened persons (the §4.6 draft reading), not barred outright.

These rulings incorporate into **Rev 4.2** alongside the OI-8/OI-9 rulings (§6) and the owner's OI-6 placement choice. The OI-6 placement (Fantasy ring / in-profile Fantasies section / exploration lens) remains the owner's open choice; nothing here picks one. Reported to ChatGPT as CLAWDIA-2026-12-02-FANTASY-002.
