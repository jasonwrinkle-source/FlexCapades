# Usability audit — baseline (independent)

**Auditor:** YoBiche (independent audit lane, `CHATTERINE-2026-12-09-USABILITY-POLISH`)
**Date:** 2026-12-09, 06:36–07:16 CST (probing), filed ~07:30 CST
**Build audited:** stamped build `2026-12-09_0628`, main `92fc27c3`
**Live or staged:** the stamped build **is live** (verified 2026-12-09 ~06:40 CST by curl on
capades.io: app.html 291,117 bytes, build marker ×24). Interactive probing ran against a
byte-identical staged copy served locally, because the VM's headless Chromium cannot reach
the live origin through the egress proxy. Verification: live `data-bootstrap.js` MD5
`9d08311b2b05699f765a5cb6648385f2` (3,179,704 bytes) matches the local copy exactly; live
app.html differs from the worktree copy (290,764 bytes) only by `?v=2026-12-09_0628`
cache-buster query strings added by the deploy packager. Every finding below was observed
on that staged copy; the one live-vs-staged difference (cache busters) cannot affect any
of them.

**Scope probed:** anonymous first visit; choosing a skin; rating a small meaningful subset;
comparison; entering an encounter. Desktop 1440×900 and mobile 390×844 (touch), prioritizing
Quest and Sexcapades on the shared UI. All four scene views entered (Scene Setter, Scene
Scribe, Scene Sentinel, Scene Steward). 0 page errors across all probes (~20 boots).

**Headline:** the desktop flow works but is undiscoverable in three places (skin switcher,
placard entry, what the rating controls mean), anonymous ratings silently vanish on reload,
and **on mobile the rating placard opens below the viewport and cannot be reached at all**
— a mobile user cannot rate. The mobile findings independently corroborate the owner's
screen-budget direction recorded during this audit window (see the note at the end).

---

## Critical

### C1 — Mobile: the rating placard opens below the viewport and is unreachable

- **Observed (390×844, touch):** double-tapping the Superheroes icon opens the placard in
  the DOM, but its sliders sit at y≈1415–1503 — roughly 570px below the visible area.
  Nothing on screen changes; no cue that anything opened or that the user should scroll.
- The document does not scroll (`documentElement.scrollHeight` = 844 = viewport height).
  The placard's only scrollable ancestor (`#markMenu`, the placard container) scrolls its
  own content by 82px, not its position. `scrollIntoView` on the puck does nothing
  (`scrollY` stays 0). The placard is genuinely unreachable by scrolling on mobile.
- The entry point is hard to hit even before that: topic navigation over-zooms so far that
  the topic icon fills the whole screen (see Mo3), so the user must guess where to
  double-tap. Three double-tap attempts at plausible points failed before one at the
  icon's exact visual centre (195, 500) opened the placard — invisibly.
- **Impact:** a mobile user cannot rate. Rating is the core interaction; on the phone it
  is a dead end with no error and no feedback.

## Major

### M1 — Anonymous ratings do not persist (Quest and Sex)

- **Observed:** rated Superheroes (Quest) Advocacy to ~48 by dragging the slider; rated
  Teasing (Sex) give/receive by dragging both sliders (pucks moved 720 → 780). After
  reload, both placards show "Unrated" and the pucks are back at centre.
- After rating (before reload), localStorage holds only `sexcapades-layout-liveSettings`;
  IndexedDB (`sx_hypermap_db`) contains **no record** for the rated topic — the rating
  was never written to persistent storage. Confirmed for a loaded sample profile and for
  anonymous rating, on both skins.
- **The placard gives no warning that the rating will not be saved.** A newcomer who
  spends minutes rating and then reloads (or closes the tab) loses everything silently.
- (Jason's own stored profiles do persist — the finding is specific to sample profiles
  and anonymous rating. Whether an explicit save/export step preserves a sample profile
  is untested; see H1.)

### M2 — Pair heading shows "The + The" for two distinct profiles

- **Observed (desktop and mobile):** with the Quest samples "The Forever GM" and "The
  Rules Lawyer" loaded, the Scene Setter heading reads **"The + The"** — a pill badge
  next to "Scene Setter". Both profiles are indistinguishable in the heading.
- Mechanism (observed in the DOM, not inferred): `<p id="negotiationProfiles">The + The</p>`,
  written by the export dialog as `i.names.join(" + ")` — and the names supplied are the
  single word "The" for both profiles. Two distinct people collapse to the same label
  wherever this heading is used.
- Note: this is a different "The" from Jason's own session profile (where "The" is
  literally the profile name). Here the full names exist and are reduced to "The".

### M3 — First paint is a bare loader; boot takes ~11–13 seconds

- **Observed:** first paint at ~5.3s shows only a stopwatch icon, "51%", and "Placing each
  topic on the hypermap" on black. Boot to interactive took **12.6s** (Sex, 944 node
  groups) on desktop and **10.6s** on mobile. No branding, value proposition, or
  guidance on the loading screen. (Skip links exist in the DOM but are visually hidden
  until focused.)
- A first-time visitor waits ~5 seconds for a black screen with a percentage, then ~7
  more seconds before anything usable appears.

### M4 — Map illegible at fit zoom

- **Observed (desktop and mobile):** at boot fit, the Sex map is a dense radial starburst
  with no readable labels and large empty margins; the Quest map is the same. A newcomer
  sees a spiky ball, not the subject. Branch labels along spokes are rotated and hard to
  read at any zoom.

## Moderate

### Mo1 — Skin switcher is undiscoverable by design

- **Observed:** a single click on the brand title (`#openAppAbout`) opens the skin menu
  after a double-click-disambiguation delay; double-click opens About instead. There is
  **no visible button, hint, or icon** for the picker beyond the title itself. A newcomer
  has no way to know the title switches skins. (Deliberate per the module comment and
  Jason's 2026-11-24 word — shift-click, triple-click, and long-press triggers were all
  removed. The finding stands: the only path is invisible.)
- The menu itself is good once found: 613×674px, two columns (Activity / Stance), 26
  skins each with name + one-line tagline, current skin checked. Picking Quest switched
  the skin in 7.7s (desktop) / 8.7s (mobile, title tap). Toast confirms
  ("Questcapades loaded — 82 topics across 8 categories").

### Mo2 — Topic picker goes stale after in-place skin switch

- **Observed:** after switching Sex→Quest via the title menu, "Choose a topic…" still
  listed the 12 Sex branches; a fresh Quest boot lists the correct 8 Quest branches.
  The picker menu is not re-populated on in-place skin switch. On production the switch
  navigates to a subdomain (full reload), so this bites the in-place path
  (localhost/staging/installed PWA).

### Mo3 — Topic navigation over-zooms; context lost

- **Observed:** navigating to a leaf ("Superheroes", "Teasing") zooms so far in that the
  topic's icon fills the viewport and all context (neighbours, labels) is lost; a
  "× Clear selection" button appears bottom-left. On mobile the icon overflows the
  screen entirely, the "× Clear selection" button overlaps the zoom controls, and the
  "Pinch to zoom · Drag to pan" hint is hidden behind the "Full" button.

### Mo4 — The placard presents ~8 unexplained rating dimensions

- **Observed (Quest):** stance chips (Champion / Neutral / No stake / Red line),
  experience chips ("In principle only" / "Lived it"), and a CROSS SLIDER panel with two
  custom sliders (Advocacy, Receptivity; ends "run it" / "play in it"; scale
  −100/−50/0/+50/+100; "Unrated" labels; "Clear" button), plus "Your note" and "Share
  this note" (unchecked by default, private). Nothing on the card explains what Champion
  vs Neutral vs "No stake" vs "Red line" mean, or Advocacy vs Receptivity.
- **Observed (Sex):** a 4-way status (Favorite / Neutral / Not interested / Hard limit)
  plus "Fantasy only" / "Already tried" flags, and give/receive sliders labelled with
  verb phrases ("teases" / "is teased", "Lean out" / "Lean in"). The verb labels do make
  the direction readable; nothing explains what "Lean out / Lean in" measure.
- The sliders are custom DIV pucks (`.xs-puck`), not `input[type=range]` — no
  `aria-valuenow`/`min`/`max` exposed. Aria-label reads "Advocacy: run it to play in it,
  and appetite" (garbled wording). Dragging works and updates live ("Leaning 48 ·
  Appetite 0" after a +150px drag; ~8–11s from navigation to rated state on desktop).

### Mo5 — FetLife kink data shown on Quest topics

- **Observed:** the Superheroes (Quest) placard says "How common is this? 33,814 FetLife
  kinksters list this interest. Source: FetLife · captured 2026-10-08" and "Popularity
  sources: FetLife — 33,814 kinksters. Single matched-topic count; spread unavailable".
  The "Genres & settings" branch placard shows "33,814 average kinksters across 1 kinks"
  — also a broken plural ("1 kinks"). Popularity is matched by topic name across domains
  with no domain framing, so a Quest user sees kink-community counts. (On Sex the same
  data is appropriate: Teasing shows "817,035 FetLife kinksters list this interest".)

### Mo6 — View-menu tooltip sticks open over the view heading

- **Observed (desktop and mobile):** after switching views, the view-menu tooltip
  ("Switch views: Hypermap for the visual hypermap, Hot List for rating topic by topic,
  Scene Setter for a moderated story guide, Scene Sentinel for safe signals, check-in
  timers, and emergency contacts, or Scribe for an informed discussion between the
  recorded stances.") stays visible and covers the "Scene Setter" heading and the pair
  names underneath it. (Mechanism hypothesis: a focus-triggered tooltip that doesn't
  dismiss after selection — see H4.)

### Mo7 — Scene Setter phase dropdowns are unlabeled

- **Observed:** each session phase (Session zero / The session / Debrief) carries two
  dropdowns ("moderate" / "standard · medium portion", etc.) whose meaning is not
  visible. The rest of the Setter is clear: operation radios with descriptions
  (Communion ⋈ / Common ground ⊙ / Circle Minus ⊖ / Full arc ⋈⊙⊖), scene-detail chips,
  a textarea with good placeholder text, "Don't re-enter your tastes here…" guidance,
  session-plan length (5 / paragraphs / balanced detail), session-zero length (1 / pages).

### Mo8 — Steward 0-profile dialog: subtitle lines overlap; 382 checkboxes, no filter

- **Observed:** the Scene Steward entry at 0 profiles opens a "Talk about this map"
  dialog over the map (a map-talk topic picker: operation radios + a "Topics" checklist
  grouped by branch). Two subtitle strings render on top of each other under the heading
  and are unreadable. The checklist lists all 382 Sex topics as checkboxes with no
  visible search or filter.

### Mo9 — Direct app deep link bypasses the age gate

- **Observed:** plain `/hosted/app.html` with no params boots straight into Sexcapades
  with no age confirmation; the string "18 or older" appears nowhere in `app/js` or
  `app/html`. The age gate lives only on `gate.html` ("I am 18 or older — Enter").
  The gate itself works well (see Strengths) and the `?skin=sex` gate flow was verified
  end to end: age confirmation → app in 5.8s. The homepage claims "Sexcapades asks you
  to confirm you are 18 or older before it lets you in" — true only via the gate page,
  not via a direct app deep link. (Usability-adjacent; flagged for the owner, not a
  pure usability defect.)

### Mo10 — Brand title crushed on mobile; "?" renders as a blank pill

- **Observed (390px):** the brand title button is 34×19px and shows only "Sex*" /
  "Quest*" — the full "Sex.Capades.IO" is clipped away. The "?" help button (22×36)
  renders as an empty rounded rectangle in screenshots; its glyph is not visible.
  Mobile touch targets: 13 of 23 visible buttons are under 44px (title 19px tall, "?"
  22×36, scene-detail chips 26px tall, Setter buttons 36px tall).

## Minor / copy

- **m1 — Icon alt-text leaks as visible text on placards:** "(symbol)" (branch placard),
  "(superhero crest)", "(teasing feather wave)" appear next to the icon in the title.
- **m2 — Picker button doesn't reflect a branch choice:** committing a branch navigates
  the map but leaves the button showing "Choose a topic…"; committing a leaf updates it
  to the topic name.
- **m3 — Debug hash leaks into the URL:** boot appends `#layout-solverMidline=repulsion`
  to the URL; it persists through skin switches.
- **m4 — Homepage number inconsistencies:** hero says "One engine. Eighteen hypermaps.";
  later "One engine, >20 maps"; "Only one map is adults-only… The other fifteen open
  straight through" (implies 16 total); the skin menu lists 26 skins.
- **m5 — Naming:** "DiscourseCapades" uses a capital C while other skins use lowercase
  "capades"; "Trip — the psychedelic experience" (lowercase "the" in the tagline).
- **m6 — Sex placard description reads auto-generated:** "Teases teasing — teasing
  stimulation. Is teased teasing — teasing stimulation. Building desire with partial
  touch, exposure, words, or near-contact while deliberately delaying the stimulation
  or release the person wants."
- **m7 — Two topic-finding controls side by side:** "Find a topic" (search) vs "Choose a
  topic…" (picker), overlapping purpose, no guidance on which to use.
- **m8 — Gate headline overlaps the mind-map:** "54 taps → see your map come alive."
  covers some node labels ("WHAT I W…", "CLARIFY" partially hidden).
- **m9 — Sentinel's Bluetooth message names the wrong browser:** "Bluetooth is not
  available in this browser (iPhone Safari has no Web Bluetooth)" shown in desktop
  Chrome.
- **m10 — Gate counter shows "000000 explorers" in staging** — verify on live (see H2).
- **m11 — Comparison surface is jargon-dense:** the "Mismatched" filter works, but the
  ⊙/⋈/⊖ operation icons have no text labels; "Curiosity?" and "Reveal" are unexplained;
  "Show group overlay" is overlapped/clipped by the avatar circle top-right; profile
  cards show "Neutral" heat with no explanation; the branch tooltip ("Your seat at the
  table — give +63 · receive +63") gives numbers with no meaning to a newcomer. Header
  shows "Charted 46% · Personal Depth Factor 25%".
- **m12 — Quick Start promises "Rate 3 topics per category in under 20 minutes"** while
  the commission target is meaningful first discovery within five minutes — a gap to
  note, not a defect. The gate promises a "10-minute tour" and "54 taps → see your map
  come alive", which sets a third, different expectation.

## Strengths (observed)

- **Accessibility basics are strong:** text contrast 13.78–15.83:1 (far above WCAG AA
  4.5:1); 0 icon buttons without labels; 0 images without alt; visible focus indicator
  (box-shadow ring on Tab); skip links present; 0 page errors across all probes.
- **Skin menu and Docs pull-down are good once found:** the Docs pull-down (How it works,
  Quick Start, Companion, Glossary, FAQ, Flyer, Privacy Policy, Methodology, Sitemap,
  TaxoPolemics) is the only in-app newcomer guidance, and it is well organized.
- **Sex age gate is well designed:** big headline, mind-map graphic, "10-minute tour"
  copy, prominent pink "I am 18 or older — Enter" button, "Exit" link.
- **Sex placard's verb labels** ("teases" / "is teased") make the give/receive direction
  readable without a rule.
- **Mobile layout is otherwise clean:** no horizontal overflow anywhere
  (`documentElement.scrollWidth` = 390 in every mobile probe); skin menu fits
  (374×703); bottom zoom controls are thumb-friendly; the hint adapts ("Pinch to zoom ·
  Drag to pan" on mobile vs "Scroll to zoom" on desktop).
- **Scene Setter 0-profile map-talk path works** and is labeled ("Talk about this map").
- **Boot-fit fix verified in live 0628:** the three restored strings
  (`__sxBootChunkPaint`, `__sxRouteChunkPaint`, `__sxCloseChunkPaint`) are present ×1
  each in the live bundle; the broken dotted forms are absent (0); the live bundle is
  byte-identical to the audited copy. All ~20 boots in this audit reached 100% and
  fitted — no stuck-at-98% boot observed.

## Accessibility (observed)

- Strengths as above. Weaknesses: **1,309 focusable elements** — a keyboard user must tab
  through every map node; custom cross sliders expose no `aria-valuenow`/`min`/`max`;
  mobile touch targets: 13/23 visible buttons under 44px (worst: title 19px tall,
  "?" 22×36, scene-detail chips 26px).

## Entry / gate / picker (observed)

- The picker is the real anonymous entry: `/hosted/gate.html?skin=sexcapades` (no
  `?return=`) client-redirects to `/picker.html`, which shows the value mind-map and all
  26 skins with taglines. Clicking a skin card navigates to its subdomain — which fails
  locally in the VM (`chrome-error://chromewebdata/`), a probe limitation, not a product
  defect (works on production).
- Gate flow with `?skin=sex` + `?return=` verified: age gate → "I am 18 or older — Enter"
  → app. Vanilla skins reveal destinations with no age gate.
- Scene Scribe opens as a list view (branches with +0 scores and topic names), not a
  dialog. Scene Sentinel (0 profiles) shows the GibberWear listener ("Listener is off",
  decoder ggwave-wasm, Bluetooth unavailable, watch setup & check-in).

## Time / click counts

| Flow | Measured |
|---|---|
| First visit → interactive (desktop, Sex) | 12.6s; first paint ~5.3s (bare loader) |
| First visit → interactive (mobile, Sex) | 10.6s |
| Skin switch, title click → Quest booted | 7.7s desktop / 8.7s mobile |
| Rate one leaf, desktop (navigation → rated, once the double-tap is known) | ~8–11s |
| Rate one leaf, mobile | **Blocked** — placard unreachable (C1) |
| Comparison, 2 profiles → Mismatched filter (mobile) | 28.4s |
| Age gate confirm → app | 5.8s to app; 10.8s to app booted |
| Scene Setter open, 2 profiles | ~2.8s |
| Scene Sentinel / Steward open | ~2.5s each |

First-time discovery is much slower than the table: nothing in the app tells a newcomer
that double-tap opens the rating sheet, that the title switches skins, or what the rating
controls mean. The table measures the mechanics after the auditor knew the gestures.

## Hypotheses (not proven — separated from observations)

- **H1 — Sample archetypes load as session-only copies** (mechanism behind M1). Whether
  an explicit save/export step preserves a sample profile's ratings is untested.
- **H2 — The gate's "000000 explorers" counter** reads a live counter that doesn't
  resolve in staging; verify on live.
- **H3 — The "The + The" names** come from a first-word short-name derivation (the code
  joins `i.names` with `" + "`; the names supplied are single-word "The").
- **H4 — The stuck view-menu tooltip** is a focus-triggered tooltip that doesn't dismiss
  after selection.

## Proposed real-user test (lightweight, consented, no intimate ratings collected)

- **5 participants** who have never used the app, on their own phones (mobile-first —
  the critical defect is mobile), plus one desktop session. 20 minutes each, remote,
  screen-share, think-aloud.
- **Tasks:** (1) open the site fresh — what is it, what do you do first; (2) switch to
  Quest; (3) rate one topic you care about; (4) compare with a sample profile; (5)
  open Scene Setter. No account, no saving.
- **What is recorded:** where they hesitate, what they tap, what they expect, where they
  get stuck — and the time to first rating. **Ratings are never recorded,
  screenshotted, or discussed.** The facilitator watches the interaction, not the
  content. No intimate data is collected or retained.
- **Success criteria:** time to first rating; whether they find the skin switcher
  unaided; whether they find the placard unaided; whether the mobile placard blocks
  them (it should, per C1 — the test confirms the severity in real hands).
- Recruit from the existing beta list with consent, or fresh volunteers.

## Audit limits

- Interactive probing ran on a byte-identical staged copy (see the live-vs-staged note
  at the top); subdomain navigation fails locally, so the production skin-switch
  navigation was not exercised end to end.
- Sample profiles only; no real user account, no stored profile, no BYOK key — AI
  generation (Scene Setter / Scene Scribe output) was not tested.
- Touch was emulated in headless Chromium, not a real device; the mobile findings
  (especially C1's geometry) are layout facts, not gesture-feel claims.
- No code was changed. No merge or deploy.

## Timing table (elapsed per step, CST)

| Step | Time | Minutes |
|---|---|---|
| Setup + live-vs-staged verification | 06:36–06:40 | ~5 |
| Desktop first visit, skin picker, rating, comparison, Setter | 06:40–06:57 | ~17 |
| Gate + picker entry probes | 06:57–07:01 | ~4 |
| Gate completion (`?skin=sex` age-gate click-through) | 07:01–07:03 | ~2 |
| Mobile probes (first visit, skin switch, rating ×4 attempts, comparison, Setter, touch targets) | 07:03–07:12 | ~9 |
| Sex placard rating + Sentinel/Steward entry | 07:13–07:15 | ~3 |
| Live boot-fit fix verification (curl + string check) | 07:15–07:16 | ~1 |
| Report writing + filing | 07:16–~07:30 | ~14 |
| **Total** | **06:36–~07:30** | **~55** |

## Note on independence and the owner direction recorded during the audit

This audit was conducted independently: Gemineigh's interface-concepts document was not
read at any point, and no concept, inventory, or implementation work was consulted while
probing. While the audit was running, Jason recorded early direction on the usability
concepts (screen budget: drop Concept C on mobile; focus on A and A+B; any B layer must
be strictly additive and single-switch reversible — `INBOX/Chatterine.md#
GEMINEIGH-2026-12-09-USABILITY-OWNER-DIRECTION`, 2026-12-09 07:13 CST). That direction
was read only after probing was complete, while preparing this filing, and it did not
change any observation above. The mobile findings — above all C1, the placard opening
below the viewport on a 390px screen — independently corroborate the screen-budget
concern behind that direction. Reconciliation of this audit with the frozen concepts doc
and Clawdia's implementation inventory is post-freeze work, not part of this report.

---

*Evidence: probe scripts and logs under `~/workspace/scratch/usability-audit/`
(`probe-desktop*.cjs`, `probe-rate*.cjs`, `probe-gate*.cjs`, `probe-mobile*.cjs`,
`probe-sex*.cjs`, `logs/*.json`); screenshots under `~/workspace/scratch/usability-audit/shots/`
(`desktop-*`, `mobile-*`). Key shots: `mobile-15-mobile-topic.png` (over-zoomed icon),
`mobile-18-placard-attempt1.png` (placard open, nothing visible),
`desktop-61-sex-placard.png` (Sex placard), `desktop-64-view-steward.png` (overlapping
subtitle), `mobile-10-setter-mobile.png` (stuck tooltip, "The + The" pill).*
