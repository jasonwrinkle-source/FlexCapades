Author: Gemineigh (Gemini)
Date: 2026-12-09
Status: Frozen independent draft — ready for reconciliation with YoBiche's audit and Clawdia's inventory
Targets: Shared UI (`app/html/`, `app/css/components/`, `app/js/modules/`, `app/js/view-nav/`, `app/gate.html`, `site-tree/public_html/picker.html`) — baseline build `2026-12-09_0628` (`main` `c30cad6b`)

# Shared Interface Usability & Polish — Independent Alternative Concepts

> **Commission:** `CHATTERINE-2026-12-09-USABILITY-POLISH` (`docs/collaboration/RESEARCH/2026-12-09-usability-polish-commission.md`).
> **Independence record:** Drafted and frozen strictly from direct inspection of the shared codebase on baseline `2026-12-09_0628` (`main` `c30cad6b`), prior to reading any YoBiche usability audit. No competing production UI has been written.

---

## 1. Observed First-Use Friction (Shared UI — Quest & Sexcapades)

Every observation below is separated into **code-verified fact** (`file:symbol`) and **UX hypothesis**. Both representative experiences — **Quest** (`quest.capades.io`, vanilla/non-18+ activity skin entering directly into `app.html`) and **Sexcapades** (`sex.capades.io`, 18+ activity skin entering via `app/gate.html`) — plus the root **Flexcapades** skin picker (`site-tree/public_html/picker.html`) share these same surfaces.

| Journey stage | Observed fact (code-verified on `2026-12-09_0628`) | UX hypothesis (mobile 375–430px & desktop 1280px+) |
|---|---|---|
| **Onboarding (0–30s)** | `picker.html` hides `.hero` (`display:none; hidden`) and auto-opens the 22-skin 2-column `#skinMenu` floating over an abstract SVG mind map. `app/gate.html` headlines `"54 taps → see your map come alive."` / `"10-minute tour"` and after 18+ confirmation reveals a destination menu (`#destinationMenu`) rather than dropping into action. Quest bypasses the gate and lands directly on an unrated radial SVG (`01-map.html`, `viewBox="-700 -980 3200 3200"`) with `#firstVisitCta` + Yolanda Biche center node. | **High cognitive & commitment load in the first 30s:** `flex.capades.io` offers 22 options with no one-sentence explanation; `sex.capades.io` anchors newcomers on a 54-tap / 10-minute chore before explaining the payoff; `quest.capades.io` drops newcomers into an unfamiliar radial graph with no 1-line "what this is / what to tap first" orientation. |
| **Navigation & chrome** | `00-head.html` places **two** topic finders side-by-side (`#searchInput` + `#topicPickerButton`), forcing a 2-row header on `<=620px` mobile (`04-header-navigation-skins.css`). `02-view-menu.js` puts all 7 views in one flat dropdown using internal product jargon (`Hot List`, `Hypermap`, `Scene Scout`, `Scene Setter`, `Scene Scribe`, `Scene Sentinel`, `Scene Steward`). Skin switching inside the app is hidden behind a long-press on the brand title. Multi-profile comparison requires long-press or `Ctrl+click` on a profile tab (`01-map.html` `#mapCompareEmpty`). `.profile-tab-heat` is `14px` tall (`06-compare-views-dialogs.css:20`). Header avatar combines 3 overlapping click targets (music center, Charted outer ring, Depth inner ring). | **Chrome crowds the viewport and hides core actions:** On mobile, header + `.toolbar` + `.map-controls` squeeze the interactive canvas. Newcomers do not know what "Scene Scout / Setter / Scribe / Sentinel / Steward" mean, cannot discover partner/sample comparison without reading hidden instructions, and miss `14px` Heat / `4px` ring targets on touch screens. |
| **Rating UX (first 5 min)** | Inside `#markMenu` (`07-placard.html`), 6 marker/flag buttons, hanky swatch, description, prevalence, community stats, and external links (Wikipedia/FetLife/Reddit/Discord) all render **above** the rating widget/sliders. On Hot List (`02-hot-list.html`), the header stacks `Submit what you've got` + privacy checkbox + `Guided Ladder / By Category` + search + `Show prior ratings` + `Show On Deck` + 4-phase progress (`24 · ~7m`, `54 · ~18m`, `108 · ~36m`, `Full`) + a ticking stopwatch (`00:00 elapsed` + Pause + Reset). On stance/dual-axis widgets, `● Adv` / `○ Rec` appear without plain-English cues. | **Primary input is pushed below the fold and feels like a timed exam:** On a 390px phone, tapping a topic on the map requires scrolling past reference links just to move the slider. On Hot List, a ticking clock + 8 header controls + a 24-topic minimum visible milestone creates form-fatigue rather than playful discovery. |
| **First reward (<5 min)** | `03d0-outline-state.js` **already computes** Phase 1 — **First Ladder** (`key: "first"`, soft floor 6 topics, cap 24, greedy orthogonal archetype separator) and `06d3-profile-about.js` already computes **Archetype Projection** (`sxArchetypeProjection`). **However:** `checkMilestoneTransition()` (`03d0-outline-state.js:624`) only triggers on `core` (54) and `deeper` (108) — **never** on `first`. When Phase 1 finishes, `03d5-outline-render.js:78–95` shows an inline banner saying *"your profile is ready for its first archetype projection"*, whose **only button** is `"Continue to Phase 2 →"`. The actual `"Project to Archetype"` action is buried inside `#profileDetailsDialog` (About tab, `04-profile.html:25`). | **The fastest solo payoff already exists in the engine — it is simply unwired from the first-use flow.** A Quest or Sexcapades newcomer can complete First Ladder (~6–12 topics, 2–4 min) and never discover their closest archetype or try a one-tap comparison with a sample/partner, because the UI only offers "keep rating." |

---

## 2. Three Concrete Low-Fidelity Alternative Concepts

All three concepts are **shared-UI designs** (zero per-skin forks; skin names, terms, and 18+ gate behavior continue flowing through existing `data-sx-term`, skin JSON, and `gate.js` rules). Each concept is designed **mobile-first (375–430px)** with explicit **desktop adaptation (1280px+)**.

---

### Concept A — "Guided First-Spark Shell" (Evolutionary Polish / Lowest Cost)

**Core idea:** Keep the existing Hypermap + Hot List architecture intact, eliminate the highest-friction chrome and layout traps, and wire the existing **First Ladder → Archetype Projection & Sample Compare** payoff directly into the first 5 minutes.

#### Wireframe — Mobile (390px) & Desktop (1280px+)

```text
MOBILE (390px) — Single-row top bar + First-Spark flow
┌─────────────────────────────────────────┐
│ [Quest ▾] [Explore & Rate ▾] [🔍] [◎][?] │  ← 1 row (48px); skin pill + grouped nav + unified search
├─────────────────────────────────────────┤
│ [You ▾]  [+ Add / Compare]   [Veil]     │  ← Compact profile strip; Heat & Export move into [You ▾]
├─────────────────────────────────────────┤
│                                         │
│     Interactive Hypermap / Hot List     │  ← Full unobstructed viewport
│                                         │
│ ┌─────────────────────────────────────┐ │  ← Appears non-blockingly at 0 ratings (dismissible)
│ │ Map what fits your table in 3 min.  │ │     or after Phase 1 First Ladder (6–12 topics):
│ │ [Start 6-topic Quick Ladder →]      │ │     "First Spark ready! Closest match: The Tactician"
│ │ or tap any branch on the map        │ │     [See Archetype]  [Compare w/ Sample or Partner]
│ └─────────────────────────────────────┘ │
└─────────────────────────────────────────┘

DESKTOP (1280px+) — Same shell, relaxed spacing
┌────────────────────────────────────────────────────────────────────────────┐
│ [Questcapades ▾]  [Explore & Rate ▾]   [🔍 Find or pick a topic…]   [◎][?] │
├────────────────────────────────────────────────────────────────────────────┤
│ Profile tabs (44px tall) [+ Add] [Compare 2+…]  │ Filters │ Veil │ Heat    │
├────────────────────────────────────────────────────────────────────────────┤
│  Hypermap (with unobtrusive corner Next-Step pill) OR full-width Hot List  │
└────────────────────────────────────────────────────────────────────────────┘
```

#### Flow Across the 4 Focus Areas
- **Onboarding (Quest & Sexcapades):**
  - `picker.html`: Unhide a crisp 2-line hero (`"Interactive maps for reflection, comparison, and better conversations."`) with 3 featured cards (including Quest & Sexcapades) above a collapsible full 22-skin directory — no auto-open dropdown covering the diagram.
  - `gate.html` (Sexcapades 18+): Replace `"54 taps → see your map come alive"` / `"10-minute tour"` with `"Rate 6 topics → see your first match & map take shape (~3 min)"`. Tapping **I am 18 or older — Enter** goes straight into the app (with Docs/Quickstart remaining one tap away in `?` / header), instead of stopping at an intermediate dropdown menu.
  - `app.html` (Quest & Sexcapades, 0 ratings): Replace the raw pulsing `#firstVisitCta` with a compact, dismissible bottom starter strip naming the exact first step (`"Rate 6 starter topics (~3 min) to reveal your archetype & map"` + `Start` button + `Browse map`).
- **Navigation:**
  - Group the 7-view dropdown (`02-view-menu.js`) into two labeled sections with 1-line plain-English subtitles:
    1. **Map & Rate:** *Hot List* (fast guided rating), *Hypermap* (visual map & overlap).
    2. **Compare & Plan (`Scene` tools):** *Scout* (check group fit), *Setter* (build a shared plan), *Scribe* (generate a story/brief), *Sentinel* (live check-in), *Steward* (guided facilitation).
  - Add a visible chevron pill on the brand title for skin switching (keeping long-press working too).
  - Collapse `#searchInput` + `#topicPickerButton` into a **single unified topic search/combobox** (`[🔍]` icon button expanding on mobile, single input on desktop).
  - Consolidate `.profile-tab-heat` (currently `14px`) and per-tab Save/Load/Close micro-icons into a **44px-tall profile action popover** on mobile (or enlarge touch targets to `>=44px` on desktop/mobile), plus an explicit **`Compare`** button next to `+` so nobody has to guess long-press/`Ctrl+click`.
- **Rating:**
  - Reorder `#markMenu` (`07-placard.html`) so **Topic Title + Rating Widget (sliders/polygon) + Favorite/Limit chips** sit at the very top above the fold; tuck Description, Prevalence, Community Stats, Hanky, and External Links into clean collapsible `<details>` sections right below.
  - On Hot List (`02-hot-list.html`), collapse the elapsed timer + `Show prior ratings` / `Show On Deck` toggles + anonymous survey opt-in behind a clean `Options ⚙` / `Submit` footer drawer, leaving only **Phase progress + Search + Topic cards** at the top.
- **First Reward (<5 min):**
  - Wire Phase 1 (`first`, 6–12 topics) completion in `03d5-outline-render.js` and `03d0-outline-state.js` to display a non-blocking **First Spark banner/card** with 3 direct actions: **`See my Archetype`** (opens `sxArchetypeProjection` inline or jumps straight to projection), **`See my Map`** (opens Hypermap focused on rated branches), and **`Compare with a Sample / Partner`** (one-tap sample picker or invite link) — alongside `Continue to Core Map`.

| Retained capabilities | Tradeoffs | Implementation cost |
|---|---|---|
| 100% of existing views, map gestures, Hot List modes, widgets, Veil, Heat, export/import, deep links, and URL params. | **Pros:** Lowest risk, fastest ship, preserves desktop power-user muscle memory, zero new navigation paradigm to learn. **Cons:** Mobile newcomers still toggle between two full-screen views (Hypermap vs. Hot List list); rating in Hot List stays a scrolling list rather than a focused mobile card stream. | **Low** (1–2 focused PRs). Touches `picker.html`, `app/gate.html`, `app/gate-assets/gate.js`, `app/html/00-head.html`, `02-hot-list.html`, `07-placard.html`, `app/css/components/04-header-navigation-skins.css`, `06-compare-views-dialogs.css`, `app/js/view-nav/02-view-menu.js`, `03d0-outline-state.js`, `03d5-outline-render.js`, `06d-profile-sheet.js`. |

---

### Concept B — "Card-First Progressive Studio" (Mobile-First Guided Lane / Medium Cost)

**Core idea:** On mobile (375–430px), a zoomable radial SVG and a dense multi-row outline are inherently desktop-native shapes. Concept B adds a **thumb-zone bottom navigation bar** and defaults mobile newcomers into a calm, **one-topic-at-a-time Rating Deck** powered by the existing Guided Ladder — then transitions smoothly into an inline **Discovery Reveal** and the live Hypermap after 6 topics. Desktop renders the exact same Deck as a sleek docked rail beside the live Hypermap.

#### Wireframe — Mobile (390px) & Desktop (1280px+)

```text
MOBILE (390px) — Card-first rating + thumb-zone bottom bar
┌─────────────────────────────────────────┐
│ [Quest ▾]  First Spark: 4 / 6    [◎][?] │  ← Ultra-clean 44px top bar; zero clutter
├─────────────────────────────────────────┤
│                                         │
│   ┌─────────────────────────────────┐   │
│   │ Campaign Tone · 4 of 6          │   │  ← Breadcrumb + progress pip
│   │                                 │   │
│   │  Tactical Grid Combat           │   │  ← Clear 22px heading
│   │  "Grid maps, positioning, and   │   │  ← 1-line plain description
│   │   crunchy turn-by-turn choices" │   │
│   │                                 │   │
│   │  [  Existing Polygon / Slider  ]│   │  ← Full-width, 48px touch zone
│   │  [  Widget — zero scroll!      ]│   │     (Adv/Rec labeled "My stance" /
│   │                                 │   │      "Open to others" on stance skins)
│   │                                 │   │
│   │  (♡ Fav) (⊘ Limit) (★ Tried)    │   │  ← 44px quick chips
│   │  ▸ Context, stats & notes       │   │  ← Collapsed by default
│   └─────────────────────────────────┘   │
│                                         │
│     [ ← Back ]          [ Skip / Next →]│  ← Thumb-reachable card controls
├─────────────────────────────────────────┤
│  [★ Rate]  [◎ Map]  [⇄ Compare]  [☰ More]│ ← Persistent 56px bottom nav
└─────────────────────────────────────────┘   (More → Scout, Setter, Scribe, Sentinel, Steward)

DESKTOP (1280px+) — Live Hypermap + Docked Rating Deck
┌────────────────────────────────────────────────────────────────────────────┐
│ [Questcapades ▾]  [Rate] [Map] [Compare] [Scenes ▾]  [🔍 Search…]   [◎][?] │
├─────────────────────────────────────────────┬──────────────────────────────┤
│                                             │ First Spark · 4 / 6          │
│         Live Interactive Hypermap           │ ──────────────────────────── │
│   (branches glow in real time as you rate)  │ Tactical Grid Combat         │
│                                             │ [ Interactive Widget ]       │
│                                             │ [♡ Fav] [⊘ Limit] [★ Tried]  │
│                                             │ [← Back]          [Next →]   │
└─────────────────────────────────────────────┴──────────────────────────────┘
```

#### Flow Across the 4 Focus Areas
- **Onboarding (Quest & Sexcapades):**
  - `picker.html`: Clean value prop + 2-tap skin cards (`Quest`, `Sexcapades`, `Browse all 22 maps`).
  - `gate.html` (Sexcapades 18+): Single-screen 18+ confirmation (`"Private, local-first map. Rate 6 topics in ~2 minutes to see your archetype & matches."`) → enters directly into Card 1 of the Rating Deck (with `[◎ Map]` one tap away in the bottom bar for browsers who want to explore first).
  - Quest (no gate): Lands on a 1-card welcome cover (`"Map how you like to play — 6 quick cards (~2 min)"` → `Start` or `Explore full map` — 0 extra mandatory clicks, tapping card 1 starts immediately).
- **Navigation:**
  - Replaces the single flat 7-item dropdown on mobile with a **4-slot thumb-zone bottom bar**:
    - **`Rate`**: Card Deck (default for newcomers) with a clean toggle to **List / By Category** (the full existing Hot List).
    - **`Map`**: Full-screen Hypermap with floating zoom/Veil pill and unified search.
    - **`Compare`**: Dedicated entry for adding a partner, loading a sample/archetype to compare against, or viewing live match overlap (eliminates hidden long-press/`Ctrl+click` discovery!).
    - **`More`**: Clean grouped sheet for *Scene Scout, Scene Setter, Scene Scribe, Scene Sentinel, Scene Steward*, plus Profile Settings / Import / Export / Help.
  - On desktop, the 4 primary tabs live inline in the top header (`Rate`, `Map`, `Compare`, `Scenes ▾`), keeping all 7 views 1–2 clicks away.
- **Rating:**
  - Renders **one Guided Ladder topic per card** using the **exact existing rating widgets** (`02i2` / `03d` inline widgets — zero rating-semantic changes!), framed with generous whitespace, 44px+ controls, plain-English dual-axis helper cues, and an optional collapsed `"Context, stats & private note"` drawer.
  - Power users can toggle `Card` ↔ `List` inside `Rate` at any moment to use the classic dense Hot List (`By Category`, `Show On Deck`, search filter).
- **First Reward (<5 min):**
  - Immediately after Card 6 (or Phase 1 First Ladder completion), Card 7 is an automatic **First Spark Reveal Card** right inside the deck:
    1. **Top Archetype Match** (live `sxArchetypeProjection` score + top 2 drivers — e.g., Quest's *"Narrative Tactician"* or Sexcapades' closest archetype).
    2. **Mini live map preview** ("6 topics mapped — tap to explore your map").
    3. **One-tap Compare**: *"Compare against a sample archetype now"* (loads 1-tap comparison!) OR *"Share a link/QR with a partner"* — plus *"Keep rating (Phase 2)"*.

| Retained capabilities | Tradeoffs | Implementation cost |
|---|---|---|
| All 7 views, classic Hot List (`List` toggle), full Hypermap & gestures, all 9 widget types, Veil, Heat, export/import, archetype projection, deep links. | **Pros:** Best mobile ergonomics and lowest cognitive load; guarantees a <3-minute first reward on both Quest and Sexcapades; makes **Compare** a first-class visible tab instead of a hidden gesture; desktop gets real-time "rate beside the map" magic. **Cons:** Introduces a new mobile bottom-bar shell + single-card wrapper over existing widgets; needs careful viewport-height handling (`100dvh`, keyboard insets, safe-area padding) and ensures all deep-link hashes (`#view=...`) map cleanly to the 4 tabs. | **Medium** (2–3 scoped PRs). Reuses existing rating engines, Guided Ladder (`03d0`), widget renderers (`03d`), and archetype projection (`06d3`); adds a lightweight `Card Deck` presenter + responsive bottom-bar/top-tabs nav shell in `app/js/view-nav/` and `app/css/components/`. Zero data-schema or rating-semantic changes. |

---

### Concept C — "Split-Focus Discovery Workspace" (Map-Hero + Live Bottom Sheet / Medium-High Cost)

**Core idea:** Keep the iconic radial **Hypermap** visible as the unmistakable hero from second 1 (so newcomers instantly grasp *"this is a living visual map of my preferences"*, not another quiz), while pairing it with a **state-driven persistent Next-Action bar** that opens a **half-height live rating sheet** (mobile) or **docked inspector panel** (desktop) so users literally watch their map branches light up in real time as they rate.

#### Wireframe — Mobile (390px) & Desktop (1280px+)

```text
MOBILE (390px) — Live Hypermap hero + sliding Bottom Sheet
┌─────────────────────────────────────────┐
│ [Quest ▾]  [Views ▾]    [🔍]  [Veil][◎] │  ← Single minimal 48px bar
├─────────────────────────────────────────┤
│                                         │
│         LIVE HYPERMAP CANVAS            │  ← Top 42–45% stays visible while rating!
│    (active topic node auto-centers &    │     Branches glow live on every tap.
│     lights up as you move the slider)   │
│                                         │
├═════════════════════════════════════════┤  ← Draggable sheet handle (Collapsed / Half / Full)
│ First Spark (3 / 6)   [Map] [List]  [×] │
│ Tactical Grid Combat · Combat & Rules   │
│ [   Existing Rating Widget (44px+)    ] │  ← Rate without leaving the map!
│ [♡ Fav] [⊘ Limit]   [← Prev] [Next →]   │
└─────────────────────────────────────────┘

When sheet is collapsed, a single 52px persistent Next-Action Pill anchors the bottom:
  • 0 ratings:   [ ★ Start 6-topic Quick Map (~2 min) ]
  • 1–5 ratings: [ Continue Quick Map (3 of 6) → ]
  • 6+ ratings:  [ ✨ Archetype: Tactician · Compare w/ Sample or Partner → ]
  • 2+ profiles: [ ⇄ 78% Overlap · Open Scene Setter or Scribe → ]

DESKTOP (1280px+) — Hero Hypermap + Docked Right Inspector/Rating Panel
┌────────────────────────────────────────────────────────────────────────────┐
│ [Questcapades ▾] [Views ▾]  [🔍 Find topic…]  [You][+ Compare] [Veil][◎][?]│
├──────────────────────────────────────────────────┬─────────────────────────┤
│                                                  │ First Spark · 3 / 6     │
│                                                  │ ─────────────────────── │
│             LIVE HYPERMAP CANVAS                 │ Tactical Grid Combat    │
│    (zoomed smoothly to active topic branch)      │ [ Rating Widget ]       │
│                                                  │ [♡] [⊘] [★] [Note]      │
│                                                  │ ▸ Context & stats       │
│   [−][Fit][+] [Legend] [Compact|Med|Full]        │ ─────────────────────── │
│                                                  │ Next: ✨ Archetype at 6 │
└──────────────────────────────────────────────────┴─────────────────────────┘
```

#### Flow Across the 4 Focus Areas
- **Onboarding (Quest & Sexcapades):**
  - `picker.html`: Hero headline + live mini-preview cards for Quest, Sexcapades, and featured maps; 22-skin index neatly sectioned below.
  - `gate.html` (Sexcapades 18+): Single-step 18+ entry → lands directly on the live Hypermap with the bottom Next-Action pill pulsed gently (`"Start 6-topic Quick Map (~2 min)"`).
  - Quest (no gate): Lands on the live Hypermap with the bottom sheet **peek-open** to Topic 1 (`"Tap to rate your first topic — watch your map light up"`), or tap the map directly to jump anywhere.
- **Navigation:**
  - Keeps a compact top bar (`Skin ▾`, grouped `Views ▾`, unified `🔍`, `Veil`, `Avatar/?`) and removes the always-on multi-row mobile `.toolbar` by folding Profile tabs + Compare + Heat into a clean **Profile/Compare drawer** triggered from a single compact pill (`You` / `You + Alex`).
  - The **state-driven bottom Next-Action bar** dynamically guides the user through the natural lifecycle (`Rate 6` → `See Archetype` → `Compare` → `Setter / Scribe`) without cluttering the header with 7 equal-weight jargon labels.
- **Rating:**
  - Tapping a node on the map OR stepping through the Guided Ladder opens the **exact same unified Rating Sheet** (eliminating the jarring visual split between `#markMenu` modal and `#outlineDialog` rows!).
  - As the user steps `Next →` through the 6 First-Ladder topics, the Hypermap canvas smoothly pans/highlights each topic node in the upper half of the screen so the user builds spatial intuition for the map *while* rating.
- **First Reward (<5 min):**
  - At 6 ratings (First Ladder complete), the bottom sheet transitions smoothly into a **Live Discovery Card** right below the newly glowing map: top Archetype match, strongest 3 rated signals, and 1-tap **"Overlay a Sample Archetype on this map"** (so the user immediately sees dual-profile overlap colors light up on the canvas!) or **"Invite a Partner"**.

| Retained capabilities | Tradeoffs | Implementation cost |
|---|---|---|
| Full Hypermap hero, all 7 views (Hot List still available in full-sheet mode), all widgets, Veil, Heat, export/import, deep links, desktop controls. | **Pros:** Uniquely showcases FlexCapades' signature differentiator (the living Hypermap) from second 1; unifies map-placard rating and guided-ladder rating into one consistent surface; state-driven Next-Action bar prevents "now what?" dead ends. **Cons:** Highest engineering complexity — requires smooth SVG viewport pan/centering above a half-height mobile sheet (`ResizeObserver` + safe touch-gesture arbitration between sheet drag, SVG pan/zoom, and polygon widget drag), and half-height map viewing on 375px phones can still feel tight on dense categories. | **Medium-High** (3–4 PRs). Touches layout shell, `#markMenu` + `03d` unification, responsive bottom-sheet / right-inspector container, SVG viewport centering when sheet is open, and state-driven Next-Action coordinator. Zero data-schema changes. |

---

## 3. Side-by-Side Comparison & Staged Synthesis Recommendation

| Criterion | Concept A: Guided First-Spark Shell | Concept B: Card-First Progressive Studio | Concept C: Split-Focus Discovery Workspace |
|---|---|---|---|
| **30-second clarity** | Good (fixes picker/gate copy & grouped nav) | **Strongest** (immediate single clear task + plain 4-tab nav) | Strong (visual map immediately explains "what this is") |
| **<5-minute first reward** | **Strong** (wires existing Phase 1 → Archetype & Sample Compare) | **Strongest** (inline Reveal Card at topic 6 + 1-tap Compare tab) | **Strongest** (live glowing map + 1-tap Sample Overlay) |
| **Mobile ergonomics (375–430px)** | Improved (1-row header, 44px targets, widget-first placard) | **Best** (thumb-zone bottom bar, 1 card/screen, zero map-gesture learning curve) | Good, but tighter vertical budget & sheet-vs-SVG gesture complexity |
| **Desktop power-user fit (1280px+)** | **Highest continuity** (minimal layout shift) | High (map + docked rating rail) | **Highest** (hero map + unified right inspector) |
| **Implementation cost & risk** | **Low** (1–2 small PRs; very low regression risk) | **Medium** (2–3 PRs; moderate new UI surface) | **Medium-High** (3–4 PRs; SVG/sheet touch arbitration risk) |
| **Reversibility** | Trivial | High (deck is additive over existing engines) | Moderate (replaces `#markMenu` modal flow) |

### Recommended Staged Path (for Parallel Reconciliation with YoBiche & Clawdia)

Rather than forcing an all-or-nothing choice before seeing YoBiche's measured usability evidence:

1. **Wave 1 — Uncontroversial Shared Foundation (from Concept A, low cost, zero architectural lock-in):**
   - Fix `picker.html` (unhide hero value prop + featured Quest/Sexcapades cards; stop auto-opening the 22-skin dropdown over the graphic) and `gate.html` (update `"54 taps / 10-minute tour"` to the real ~6-topic / 3-minute First Ladder promise; enter directly after 18+ confirmation).
   - Group the 7-view menu (`02-view-menu.js`) into *Map & Rate* vs. *Compare & Plan* with 1-line plain-English subtitles; add a visible skin-switcher cue on the brand title; unify `#searchInput` + `#topicPickerButton`; fix sub-44px touch targets (`.profile-tab-heat` at `14px`, profile tab actions) and add an explicit **`Compare`** button next to `+`.
   - Reorder `#markMenu` (`07-placard.html`) so the rating widget sits above reference links/stats; simplify the Hot List header (collapse elapsed timer & secondary toggles into options).
   - **Wire the missing First Reward:** connect Phase 1 (`first`, 6–12 topics) completion (`03d0-outline-state.js`, `03d5-outline-render.js`) directly to **`See my Archetype`** (`sxArchetypeProjection`) and **`Compare with a Sample / Partner`**.
2. **Wave 2 — Single Consequential Design Decision for Jason (after reconciling with YoBiche's audit):**
   - Once YoBiche's independent audit shows where mobile newcomers actually drop off or get confused, present Jason with one crisp decision:
     - **Stop at Wave 1 (Concept A)** if polishing the existing shell already clears the 30-second / 5-minute bar; OR
     - **Adopt Concept B's Mobile Card Deck + 4-tab bottom bar** (maximum mobile simplicity & thumb ergonomics); OR
     - **Adopt Concept C's Live-Map Bottom Sheet / Right Inspector** (maximum visual map identity from second 1).

---

## 4. Hard-Constraint Verification Checklist

- [x] **No mandatory extra consent clicks or new rating requirements:** Zero new modals, zero new consent gates, zero new required ratings. Existing 18+ Sexcapades gate and optional anonymous survey consent remain untouched in policy.
- [x] **Veil & privacy rules preserved:** Veil control remains prominent in all three concepts; private notes remain private-by-default; zero participant data or server-side tracking changes introduced.
- [x] **Rating semantics, import/export, comparison, deep links, skin identity, and advanced tools preserved:** Every concept reuses the exact existing rating widgets, Guided Ladder math, archetype projection, comparison/match engine, import/export dialogs, URL hash/query routes, and `data-sx-term` skin adaptation — all 7 views remain reachable.
- [x] **No per-skin forks:** All three concepts operate purely in shared `app/` + `picker.html` surfaces, validated against both **Quest** (no gate, activity/table framing) and **Sexcapades** (18+ gate, partner/play framing).
- [x] **No competing production UI implemented / no deploy:** Research & design artifact only, frozen cleanly on `main`.
