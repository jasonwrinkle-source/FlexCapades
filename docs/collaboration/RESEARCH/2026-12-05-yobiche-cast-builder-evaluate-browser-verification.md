# Cast Builder Evaluate — independent browser verification

**What this is:** the browser-evidence leg for Cast Builder Evaluate. I drove the
real app in a headless browser against a staged copy and watched what actually
happened in the viewport. This is evidence, not a pass or fail on the whole
feature — the retest verdict stays at HOLD until the full verdict is given
elsewhere.

**Date:** 2026-12-06, morning (America/Chicago). Work ran 04:30–05:20 CST.

## Environment (so the evidence can be reproduced)

- **Head verified:** the retest2 repair head, `6ca788e5e137513bdd9f480e0a9cc87ca1bd3426`
  ("Cast Builder Evaluate retest2 repair: hosted bootstrap mirror"). It changes
  only the hosted bootstrap bundle.
- **Browser:** Muse Browser 158.0.8127.123 (headless Chromium, driven by
  Playwright).
- **Staged copy:** an isolated worktree at
  `~/workspace/scratch/cast-builder-verify-2026-12-06/repo`, checked out at
  exactly that head, working tree clean. Served on `http://127.0.0.1:8000`
  from the worktree's `site-tree/public_html`. The shared working tree's app
  files were not touched.
- **No provider key, no provider egress, no merge, no deploy.** All profiles
  are test fixtures (Adam Peasant, Eve Vale, Note Probe, and two crafted
  profiles Alice Test / Bob Test). The Scribe regression check generates a
  prompt locally and makes no provider call.
- **Bundle parity (staged bundle matches the head's source):**
  - `app/data/data-bootstrap.js` and
    `site-tree/public_html/hosted/app-assets/data-bootstrap.js` are both
    SHA256 `2f1f380e0dc396de64c04c082842c7dbe537774b419e3334b4a9e83dd53af573`
    (matches the retest3 report's hash).
  - `app/data/data-features.js` and
    `site-tree/public_html/hosted/app-assets/data-features.js` are both
    SHA256 `e9d4530d29ee1403e8b1bef7b34f4e005aa0324d8d8c29af2e938b44b5b8b2d0…`
    (identical to each other).
  - Staged checkout is exactly the head above; working tree clean.

## How the panel is reached

The Cast Builder panel lives inside the Scribe choice dialog ("Cast Builder —
Evaluate"). The features pack loads lazily: it loads at once when the URL
points at a Scribe/Setter view, or on the first pointer/key press. Once loaded,
`window.__sxCastBuilder` (version 2) and the host bridge
`window.__sxCastBuilderHost` are present and the panel is mounted.

## Per-check verdicts

Each verdict is one of: **observed working** (seen in the viewport),
**observed failing** (seen not working), or **could not observe** (with why).
Engine-only results (from calling the evaluate function directly, not from
watching the panel) are labelled as such.

### Boot and panel — desktop (1440×1000)

- **App boots clean.** Observed working. Title "Sex.Capades.IO", DOM about
  6.78 MB, boot dialog hides, Cast Builder v2 and the host bridge are
  present, panel mounted in the Scribe choice dialog. Zero JS page errors.
  The only failed requests are the known avatar-music MP3 404s (21 in the
  first run; none in the main probe run — likely cached). Pre-existing,
  non-critical, same as the deploy verification.
- **Panel opens with Scribe.** Observed working. After importing Adam and
  Eve, the Scribe tab opens the choice dialog and the panel is visible, with
  a Role select (6 roles), a Subject select, a Topics multi-select, an
  Evaluate button, and the criteria paragraph.

### The panel does not refresh when Scribe opens — observed failing (usability)

- **The subject roster is EMPTY until the user touches the panel.**
  Observed failing. Right after opening Scribe, the Subject select has 0
  options and the topic selector is empty, even though Adam and Eve are
  loaded. The panel only refreshes on focus/pointer interaction inside it,
  or when Evaluate is clicked. After focusing the Subject select, the roster
  populates (Adam Peasant, Eve Vale) and the topic selector shows 382
  topics. A user opening Scribe sees an empty roster first and has to click
  into the panel before it fills in.

### First Evaluate click is swallowed — observed failing (usability)

- **The first Evaluate click after opening Scribe renders nothing.**
  Observed failing. In a fresh context, opening Scribe and clicking
  Evaluate directly produced 0 results. The button moved under the pointer:
  its x went from 601 to 901 (300 px right) because the pointerdown refresh
  rebuilds the selects and shifts the layout, so the click lands
  off-button and the button's handler never fires. A second Evaluate click
  renders results (layout stable by then). So a user opening Scribe and
  clicking Evaluate sees nothing happen on the first click and has to click
  again. (Once the roster is already populated — e.g. after focusing the
  panel first — Evaluate works on the first click.)

### Evaluate — default (no explicit topics)

- **Evaluate renders a result for the other profile.** Observed working.
  Subject Adam, candidate Eve: "Eve Vale (loaded-profile) — qualified;
  role evidence 101; canonical scores unavailable; group metrics
  unavailable: 97 shared-ground topic(s)…; 77 complementary topic(s)…".
  The row names the candidate and source class, states qualification and
  the role evidence count, states that canonical scores and group metrics
  are unavailable, and carries a rationale (the shared and complementary
  topic lists).
- **Panel results match the evaluate function output.** Observed working
  (cross-check). The panel's rendered rows match the direct evaluate call
  (same count and order). Eve: qualified, role evidence 101, sufficiency
  "sufficient", affinity 97, complementarity 77, tension 0.

### Late profile loading

- **A profile loaded late is picked up.** Observed working. Importing Note
  Probe while the panel was open, then focusing the panel, added "Note
  Probe" to the subject roster. Re-running Evaluate then listed Note Probe
  as a candidate (2 results). It is not silently dropped.

### Explicit selection

- **Explicit subject change works.** Observed working. Changing the Subject
  select to Eve made Adam and Note the candidates (2 rows, Eve no longer a
  candidate).
- **Explicit topics produce coverage.** Observed working. Selecting 3
  explicit topics (Collars & symbols, and two others) made the rows show
  "explicit coverage 1/3" (Adam: "eligible suggestion, evidence
  insufficient; role evidence 1; explicit coverage 1/3").

### Duplicate scope

- **Re-importing the same file creates a distinct profile, and the panel
  lists it separately.** Observed working (reclassified — see note). After
  re-importing Adam, the roster showed "Adam Peasant, Eve Vale, Note Probe,
  Adam Peasant (2)". The copy gets a new runtime id
  (`profile-adam-peasant-2`) and a new identity (the fixture carries no
  uuid/id, so the app mints one). Listing the copy as "Adam Peasant (2)" is
  correct — it is a separate profile, not the same one twice. My original
  check assumed the re-import was the same identity; it is not.
- **The evaluate function dedupes a truly duplicated candidate.**
  Engine-only. Passing the same candidate twice (same uuid) to evaluate()
  returned the expected count with `duplicatesDropped: 1`. The panel's
  roster is not the dedupe point; the evaluate function is.

### Veil / hidden scope

- **Enabling Eve's Veil shrinks her scope and her evidence.** Observed
  working (corrected re-run). Enabling Eve's Veil at level 50 through her
  Veil popover (the proper UI path) dropped her allowed topics from 382 to
  83, and her role evidence in Evaluate dropped from 101 to 81 (80
  shared-ground topics). The row still states "canonical scores
  unavailable; group metrics unavailable". At level 90 the allowed count
  is 39; at 100 it is 36; at 0 it is 107. The Veil filters correctly.
  - Correction: my first attempt at this check reported no change (382
    before and after). That was a probe error, not a product defect — I set
    the hidden popover controls directly without opening the popover, which
    targeted the wrong profile (the popover resolves to the profile it was
    opened for; without opening it, it resolves to the active profile,
    which was not Eve at that moment). The clean re-run above, opening
    Eve's popover properly, confirms the Veil works.

### Derived profiles

- **No derived/group profile appears in the roster.** Observed working,
  but weak: no derived/group profile was loaded in this session, so there
  was nothing to exclude. The bridge reported all loaded profiles as
  `loaded-profile` (Adam, Eve, Note Probe, Adam Peasant (2)).
- **A derived/group candidate is unsupported with evidence not read.**
  Engine-only. Calling evaluate() with a `derived-group` candidate
  returned `unsupported: true` with an empty evidence list. I could not
  load a derived/group profile through the UI in this session, so the
  panel's exclusion of derived profiles from its roster is **could not
  observe** (no UI path to create one was exercised); only the engine-level
  behaviour is confirmed.

### Role ranking and coverage

- **Role ranking orders qualified first, then role evidence count.**
  Engine-only, cross-checked against the panel. For fireside-companion
  with Adam as subject: Adam Peasant (2) qualified (role evidence 122),
  then Eve Vale qualified (101), then Note Probe not qualified /
  insufficient (role evidence low). The ordering follows qualified (with
  sufficient evidence) first, then role evidence count. The panel's
  rendered order matched the evaluate output in the default check above.
- **Coverage appears when explicit topics are selected.** Observed
  working (see Explicit selection).

### Scribe regression

- **A basic Scribe operation still works.** Observed working. Clicking
  "Prompt" in the Scribe choice dialog generated prompt text into the
  scene prompt box (102,823 characters, starting with the compare-settings
  header and a story prompt). No provider call was made. The Cast Builder
  changes did not break Scribe's prompt generation.

### Mobile (390×844, touch)

- **Mobile boot and panel render.** Observed working. Panel visible with
  6 roles, subject select, Evaluate button.
- **Mobile Evaluate runs and renders results.** Observed working. 1 result
  row rendered.

### No JS page errors

- **Zero JS page errors across the whole run.** Observed working. This
  covers the desktop, privacy, mobile, and first-click contexts. (The MP3
  404s are failed asset requests, not JS errors.)

## The privacy fix — the key retest2 repair (Alice / Bob)

This is the defect the retest2 repair addresses: a candidate-private imported
topic could pass as canonical merely because the map had painted it, and a
same-ID private label could substitute for the canonical or subject-owned
label. I built two crafted profiles that collide on purpose:

- **Alice Test:** 40 shared canonical topics plus a custom topic
  `subtopic-c0001-mine` labelled **"Mine"** (parent: Power exchange).
- **Bob Test:** the same 40 shared topics plus the same custom topic id
  `subtopic-c0001-mine` labelled **"mine"** (same id, different case
  label) plus a second custom topic
  `subtopic-c0001-secret-candidate-topic` labelled **"Secret Candidate
  Topic"** (Bob's private topic).

Both were imported, then the map was visited so painting populated the shared
registry with both profiles' imports, then Scribe was opened with Alice as
subject. All of the following were observed in the browser:

- **Alice's shared custom topic shows HER label "Mine", not Bob's "mine".**
  Observed working. Her topic selector lists
  `subtopic-c0001-mine` as "Mine".
- **Bob's private custom topic is absent from Alice's selector.** Observed
  working. `subtopic-c0001-secret-candidate-topic` does not appear in
  Alice's topic list.
- **No private label leaks into Evaluate results.** Observed working.
  Running Evaluate with Alice as subject produced a Bob row with no
  "Secret" text in it.
- **Bob appears as a candidate for Alice (not silently dropped).**
  Observed working. "Bob Test (loaded-profile) — qualified; role evidence
  22…".
- **Bridge: Alice's scope uses her label; Bob's private topic is outside
  it.** Observed working (bridge read). `topics(Alice)` shows the shared
  custom topic as "Mine" and does not include Bob's private topic;
  `veilAllowedTopicIds(Alice)` does not include Bob's private topic id;
  `scopedPair(Alice, Bob)` labels the custom topic "Mine".
- **Bob still sees his own private topic.** Observed working (bridge read).
  `topics(Bob)` shows both his custom topics with his own labels ("mine"
  and "Secret Candidate Topic"). Owner visibility is preserved; the fix
  only stops the label leaking into *another* profile's view.
- **Correction on one check:** my selector check flagged "Secrets" and
  "Secret identity" as containing "Secret". Those are legitimate canonical
  Sex-skin topics (present in `app/data/skins/sexcapades.json`), not Bob's
  private label. Bob's private label is "Secret Candidate Topic", which is
  not canonical and does not appear in Alice's selector. There is no leak;
  my check's substring was too broad.

## What could not be observed

- **Derived/group profile in the panel roster.** No derived/group profile
  was loaded through the UI in this session, so the panel's exclusion of
  derived profiles from its roster is unobserved. The engine-level
  behaviour (derived candidate unsupported, evidence not read) is
  confirmed; the UI exclusion is not.
- **Guided Socratic stage 1.** Out of scope for this check (its head stays
  queued). Not verified here.
- **A live provider call.** Deliberately not done (no key used). The
  Scribe regression check generates a prompt locally only.

## Findings that need a fix (observed in the viewport)

1. **First Evaluate click is swallowed.** After opening Scribe, the first
   click on Evaluate renders nothing because the pointerdown refresh
   rebuilds the selects and moves the button ~300 px right, so the click
   lands off-button. The user has to click Evaluate a second time (or
   click into the panel first). This is the most visible defect found.
2. **The panel does not refresh when Scribe opens.** The subject roster is
   empty (0 options) until the user interacts with the panel. A user
   opening Scribe sees an empty roster first. (Related to finding 1 — the
   first click is the thing that populates it, but the click itself is
   lost to the layout shift.)

## What this evidence does and does not say

- The **privacy repair at the centre of the retest2 head is confirmed in
  the browser**: Alice sees her own label, Bob's private label does not
  leak into Alice's selector or into Evaluate evidence, and Bob still sees
  his own topic. The shared registry no longer substitutes a same-ID
  private label for the subject-owned one.
- Evaluate, late loading, explicit selection, Veil filtering, role
  ranking, coverage, Scribe prompt generation, and the mobile panel all
  behaved as specified when observed in the viewport.
- The two usability defects above (empty roster on open; first Evaluate
  click swallowed) are real and visible to a user, but they are not
  privacy defects and they do not change the privacy verdict.
- The derived-profile UI exclusion is unobserved (no derived profile was
  loaded through the UI). That leg stays open.
- This report is the evidence leg only. It does not declare a pass or fail
  on the whole Cast Builder Evaluate feature; the retest HOLD stands until
  the full verdict is given elsewhere.

## Files and evidence

- Probe scripts and raw results (scratch, not committed):
  `~/workspace/scratch/cast-builder-verify-2026-12-06/` — `probe.cjs`
  (main probe), `results.json` (per-check verdicts), `diag3.cjs`,
  `diag4.cjs`, `diag5.cjs` (first-click reproduction), `diag-veil.cjs`,
  `diag-veil-panel2.cjs` (Veil re-run), `alice-test.sexcapades.json`,
  `bob-test.sexcapades.json` (crafted collision profiles),
  `uncommitted-app-stamp-2026-12-06.diff` (backup of unrelated
  uncommitted app changes found in the shared tree — not mine, not
  touched).
- Isolated worktree (staged copy): `~/workspace/scratch/cast-builder-verify-2026-12-06/repo`
  (head `6ca788e5e137513bdd9f480e0a9cc87ca1bd3426`, clean). The staging
  server on port 8000 was stopped at the end of the work.
- The report itself was written on a clean worktree of origin/main
  (`4d8c8874`), because the shared working tree was in a packaging state
  (local merges of the Cast Builder and Socratic heads for a combined
  live-verification package, plus uncommitted stamp changes) that is not
  main. Those local merges and uncommitted changes were left untouched.
