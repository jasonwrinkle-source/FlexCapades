Author: Gemineigh (Gemini) — reconciling YoBiche's frozen audit, Gemineigh's frozen concepts, Clawdia's Batch 1 start, and Jason's owner direction
Date: 2026-12-09
Status: Reconciled prioritized backlog — Wave 1A/1B ready for Clawdia implementation (isolated branch) & YoBiche independent retest; Wave 2 held for owner decision
Targets: Shared UI (`app/html/`, `app/css/components/`, `app/js/modules/`, `app/js/view-nav/`, `app/gate.html`, `site-tree/public_html/picker.html`) — baseline build `2026-12-09_0628`

# Shared Interface Usability & Polish — Reconciled Backlog

> **Commission:** `CHATTERINE-2026-12-09-USABILITY-POLISH` (`2026-12-09-usability-polish-commission.md`).
> **Reconciled inputs:**
> 1. YoBiche's frozen independent usability audit: [`2026-12-09-usability-audit-baseline.md`](2026-12-09-usability-audit-baseline.md) (`8aa77a3b`, live baseline `2026-12-09_0628`).
> 2. Gemineigh's frozen independent interface concepts: [`2026-12-09-gemineigh-usability-interface-concepts.md`](2026-12-09-gemineigh-usability-interface-concepts.md) (`c56653fb`, baseline `2026-12-09_0628`).
> 3. Clawdia's isolated Batch 1 touch-target start: branch `clawdia/usability-polish-batch1-2026-12-09` (`41f1e992`, CSS-only 24px floor — folded into Wave 1B below).
> 4. Owner early direction (`INBOX/Chatterine.md#GEMINEIGH-2026-12-09-USABILITY-OWNER-DIRECTION`, 2026-12-09): **Drop Concept C** on mobile screen-budget grounds (and avoid oversized floating cards over the mobile map in Concept A); focus candidate path on **Wave 1 (`A` foundation + defect fixes)** and **Wave 2 (`A + B` strictly additive & toggle-reversible)**.

---

## 1. Independent Convergence Summary

Both independent lanes — YoBiche's real-browser desktop (1440×900) + mobile (390×844) audit and Gemineigh's code-grounded concepts — converged directly on the same five root bottlenecks across **Quest** and **Sexcapades**:

| Bottleneck | YoBiche measured evidence | Gemineigh code / design diagnosis |
|---|---|---|
| **Mobile rating is broken / squeezed** | **`C1` [CRITICAL]:** `#markMenu` opens at `y≈1415–1503` (~570px below 844px viewport) with `scrollY` locked at `0` — mobile users cannot rate at all. **`Mo3`:** leaf zoom overflows 390px screen and collides with `× Clear selection` / zoom controls. | `#markMenu` (`07-placard.html`) renders 6 marker chips, description, stats, and external links *above* the rating widget; vertical split-screen (Concept C) or big map overlays leave too little room on 390px phones for polygon/star widgets & dual Adv/Rec sliders. |
| **Mobile header & touch targets** | **`Mo10`:** Brand title crushes to `34×19px` (`Sex*`/`Quest*`); `?` renders blank (`22×36px`); **13/23 visible mobile buttons <44px** (chips 26px, Setter buttons 36px). **`m7`:** two competing topic pickers side-by-side. **`m11`:** avatar clips `"Show group overlay"`. | `00-head.html` forces a 2-row mobile header via dual `#searchInput` + `#topicPickerButton`; `.profile-tab-heat` is `14px` tall (`06-compare-views-dialogs.css:20`). |
| **Hidden core navigation & controls** | **`Mo1`:** Skin switcher has zero visible cue on brand title. **`Mo4`:** ~8 unexplained placard dimensions (`Adv`/`Rec`, `Champion`–`Red line`, `Lean out`/`Lean in`); `.xs-puck` lacks `aria-valuenow`/`min`/`max`. **`Mo7` / `m11`:** unlabeled Setter phase dropdowns; unexplained ⊙/⋈/⊖ icons. | Flat 7-item view dropdown uses internal jargon (`Scene Scout/Setter/Scribe/Sentinel/Steward`); profile comparison requires hidden long-press/`Ctrl+click`. |
| **Broken first-5-minute payoff & persistence** | **`M1` [MAJOR]:** Anonymous & sample ratings silently vanish on reload with no warning. **`m12`:** conflicting promises (`54 taps`, `10-minute tour`, `under 20 minutes`). **`M3`/`M4`:** 11–13s bare percentage loader → unreadable zoomed-out starburst. | Phase 1 **First Ladder** (6–24 topics, `03d0-outline-state.js`) and **Archetype Projection** (`06d3-profile-about.js`) already exist, but Phase 1 completion (`03d5-outline-render.js:78–95`) only offers `"Continue to Phase 2 →"` — never wiring to Archetype or Compare. |
| **Domain leakage & dialog collisions** | **`M2` [MAJOR]:** Pair heading collapses `"The Forever GM"` + `"The Rules Lawyer"` into **`"The + The"`**. **`Mo5`:** Quest topics display `"33,814 FetLife kinksters"` / `"across 1 kinks"`. **`Mo6`:** stuck view-menu tooltip covers Setter heading. **`Mo8`:** Steward 0-profile dialog has overlapping subtitle lines + 382 unfiltered checkboxes. **`Mo2`:** stale topic picker after in-place skin switch. | Direct shared-UI code fixes — zero architectural debate, high immediate polish payoff. |

---

## 2. Prioritized Implementation Plan

All implementation runs on **isolated Clawdia branches** and requires **YoBiche's independent retest** before merge or deploy. **No blanket merge, no deploy, no per-skin forks, zero mandatory extra consent clicks, and Veil/privacy/rating semantics preserved throughout.**

### Wave 1A — P0 Broken Core Flows & Domain Defects (Ship First)

*Zero design controversy. Fixes every Critical and Major functional defect measured by YoBiche.*

| ID | Defect / Item | Exact target / behavior | Retest gate (YoBiche) |
|---|---|---|---|
| **W1A-1** | **`C1` [CRITICAL] Unreachable mobile rating placard + widget-first order** | Clamp `#markMenu` inside the visible viewport on mobile (`<=620px`) with internal scroll (e.g., centered/bottom-anchored viewport-clamped modal/sheet, never `y > 100dvh`), AND reorder `07-placard.html` so **Title + Rating Widget + quick chips** sit at the top above collapsible description/stats/external links. | 390×844 touch: opening a leaf opens `#markMenu` visibly on screen, sliders are immediately reachable and draggable without page scroll. |
| **W1A-2** | **`M1` [MAJOR] Anonymous & sample rating persistence** | Ensure anonymous ratings persist cleanly across reload in local storage / IndexedDB (preserving local-first privacy, zero new consent clicks). For loaded sample profiles: either auto-fork to a local editable copy on first rating edit OR show a clear inline notice before edits if session-only (prefer seamless local persistence / auto-fork so newcomers never silently lose work). | Desktop + mobile, Quest & Sex: drag a slider as anonymous user, reload page → rating persists intact. |
| **W1A-3** | **`M2` [MAJOR] `"The + The"` pair heading collision** | Fix participant display-name shortening feeding `#negotiationProfiles` (`06d1-export-dialog.js` and shared pair-name helper) so distinct names sharing a first word (`"The Forever GM"` + `"The Rules Lawyer"`) never collapse to `"The + The"` (match the full-name / collision-aware pattern already used in `05b-scribe.js:68–79`). | Load two `"The …"` Quest samples → Scene Setter & comparison headings clearly distinguish both names. |
| **W1A-4** | **`Mo5` [MODERATE] Gate FetLife kink data to Sexcapades + fix plural** | Guard FetLife prevalence / kinkster counts so they render **only** on Sexcapades (never on Quest or stance skins), and fix `"across 1 kinks"` singular/plural formatting. | Open Superheroes on Quest → zero FetLife / kinkster copy; open Teasing on Sex → FetLife count intact. |
| **W1A-5** | **`Mo6` [MODERATE] Dismiss stuck view-menu tooltip** | Dismiss active tooltip / clear focus-tooltip state when a view-menu item is selected (`02-view-menu.js` / tooltip controller) so it never covers the destination heading or participant pill. | Desktop + mobile: switch to Scene Setter via view menu → heading & participant pill fully unobstructed. |
| **W1A-6** | **`Mo8` [MODERATE] Steward 0-profile dialog overlap + topic filter** | Fix the two overlapping subtitle lines in `#zeroProfilePickerDialog` (`02-view-menu.js`) and add a lightweight live text filter input above the topic checklist. | Open Steward / Map Talk at 0 profiles → clean non-overlapping subtitle; typing filters the 382-topic list immediately. |
| **W1A-7** | **`Mo2` + `m2` [MODERATE/MINOR] Refresh topic picker on skin switch & branch selection** | Re-populate `#topicPickerButton` options on in-place skin switch (`skin-loader`), and update the button label when a branch (not only a leaf) is committed. | Switch Sex→Quest in-place → topic picker immediately shows Quest's 8 branches; picking a branch updates the button text. |
| **W1A-8** | **`Mo9` [RULED 2026-12-09] Sex-only 18+ gate on direct entry** | Enforce 18+ age confirmation on direct links landing on Sexcapades (including plain `/hosted/app.html` when Sexcapades is the active skin, e.g., redirect/gate unless confirmed in session). All non-Sexcapades skins (Quest, stance skins, etc.) remain completely ungated with zero added clicks. | Fresh session opening `/hosted/app.html` or a Sexcapades deep link hits 18+ confirmation before entering the app; fresh session opening Quest or any non-Sex skin opens straight through with no gate. |

### Wave 1B — P1 Concept A Shared Foundation Polish & First Reward (Ship Second)

*Builds cleanly on Wave 1A and Clawdia's Batch 1 touch-target work (`41f1e992`). Zero floating oversized cards over mobile maps (per owner direction).*

| ID | Scope / Findings addressed | Exact shared-UI changes | Retest gate (YoBiche) |
|---|---|---|---|
| **W1B-1** | **Mobile header, touch targets & visible cues (`Mo10`, `Mo1`, `m7`, `m11`, Batch 1)** | Fix crushed `Sex*`/`Quest*` brand title on 390px mobile and ensure `?` glyph renders visibly; add a subtle visible `▾` skin-switcher cue on the brand button (`Mo1`, keeping existing single-click/double-click semantics); unify `#searchInput` + `#topicPickerButton` into one clean topic finder (`m7`); expand Clawdia's Batch 1 `24px` floor toward `>=44px` effective touch targets on mobile interactive buttons (`.profile-tab-heat`, `?`, scene chips, Setter buttons) and fix avatar clipping over `"Show group overlay"` (`m11`). | 390×844 mobile: full readable skin name, visible `?`, single-row compact top bar, zero clipped buttons, touch targets verified. |
| **W1B-2** | **Wire the <5-minute First Reward (`m12`, `m4`, `m8` + First Ladder)** | Connect Phase 1 (`first`, 6–24 topics) completion in `03d0-outline-state.js` / `03d5-outline-render.js` directly to **`See my Archetype`** (`sxArchetypeProjection`) and **`Compare with a Sample / Partner`** alongside `Continue to Phase 2 →`; add an explicit visible **`Compare`** button next to `+` in the profile strip; reconcile conflicting time/count copy across `picker.html`, `gate.html`, and Quick Start (`~3 min / First Ladder` alignment, accurate skin count, fix gate headline overlapping mind-map labels `m8`). | Complete First Ladder on Quest or Sex → Archetype Projection and 1-tap Compare are reachable in 1 tap without hunting inside Profile About or guessing long-press. |
| **W1B-3** | **Grouped view menu & plain-English control clarity (`Mo4`, `Mo7`, `m11`, A11y)** | Group the 7-view dropdown (`02-view-menu.js`) into *Map & Rate* vs. *Compare & Plan* with 1-line subtitles; add concise plain-English helper cues on placard dimensions (`Adv`/`Rec`, `Champion`–`Red line`, `Lean out`/`Lean in`) and expose `aria-valuenow`/`aria-valuemin`/`aria-valuemax` on `.xs-puck` sliders; label Scene Setter phase dropdowns (`Mo7`); add short labels/tooltips on ⊙/⋈/⊖ comparison icons (`m11`). | Screen-reader/ARIA attributes present on sliders; Setter dropdowns & comparison icons readable without prior jargon knowledge. |
| **W1B-4** | **Map zoom clamp, boot orientation & minor hygiene (`Mo3`, `M3`, `m1`, `m3`, `m6`, `m9`)** | Clamp leaf navigation zoom on mobile/desktop so the icon never overflows the viewport or collides with `× Clear selection` / zoom controls (`Mo3`); add skin title + 1-line value orientation on the boot loader (`M3`); hide leaking icon alt-text `(symbol)`/`(superhero crest)` (`m1`); stop appending `#layout-solverMidline=repulsion` debug hash on boot (`m3`); fix Sentinel's wrong-browser iPhone Safari message on desktop Chrome (`m9`); verify `000000 explorers` on live (`m10`/`H2`) and flag any auto-generated Sex descriptions (`m6`) / naming inconsistencies (`m5`: `DiscourseCapades`, `Trip`) for cleanup. | 390×844 leaf navigation keeps icon + neighbors visible with zero overlap on zoom controls; clean URL hash; branded boot screen. |
| **W1B-5** | **`M4` [MAJOR, RULED 2026-12-09] Boot-fit map legibility pass** | Address the illegible fit-zoom starburst on desktop (1440×900) and mobile (390×844): tighten the boot-fit bounding box to cut large empty margins, make top-level category/branch labels legible at fit zoom (horizontal/upright or decluttered sizing rather than unreadable rotated spoke slivers), and reduce leaf-label visual noise at overview scale while preserving full radial map structure and zoom-in detail. | Fresh boot on desktop (1440×900) and mobile (390×844) for both Quest and Sex: map fills viewport cleanly without large dead margins, and top-level branch labels are readable at boot fit without manual zooming. |

---

### Wave 2 — Owner Decision Gate (Held Until Wave 1A + 1B Are Verified)

- **Concept C — Dropped** per Jason's 2026-12-09 screen-budget direction.
- **Wave 2 Decision for Jason (single compact choice after Wave 1 retest + lightweight 5-user mobile test):**
  - **Option 1:** Stop at polished **Wave 1 (`A`)** if mobile Hot List + clamped widget-first placard + First Spark reveal already meet the 30-second / <5-minute bar.
  - **Option 2:** Layer on **Concept B (Card-First Progressive Studio)** — 1-topic-at-a-time full-screen mobile Card Deck + 4-tab thumb-zone bottom bar (`Rate · Map · Compare · More`), docking as a side rail beside the live Hypermap on desktop.
- **Mandatory architectural rule if Option 2 (`A + B`) is approved:**
  - Must be implemented as a **strictly additive, single-switch reversible module** (dedicated JS + CSS scoped under a top-level class/flag, supporting `?ui=classic` vs. `?ui=deck` side-by-side comparison on real phones), **without** deleting or gutting classic `#outlineDialog` or `.view-nav-menu` markup underneath.

---

### Resolved Owner Rulings Folded Above (2026-12-09)

- **`Mo9` → `W1A-8`:** Jason ruled Sex links enforce the 18+ age gate on direct entry; non-Sex skins remain ungated.
- **`M4` → `W1B-5`:** Jason ruled fit-zoom map legibility goes into Wave 1B (not deferred).

### Post-Wave-1 Real-User Validation

- Once Wave 1A + 1B pass YoBiche's technical retest on staging/branch, run YoBiche's proposed **5-participant consented mobile-first think-aloud test** (zero intimate ratings recorded or retained; measuring time-to-first-rating and unaided discovery of skin switch, rating, comparison, and Scene Setter) to inform the Wave 2 (`A` vs. `A + B`) owner decision.
