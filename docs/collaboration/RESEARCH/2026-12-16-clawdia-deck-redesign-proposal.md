# Deck redesign proposal — map-linked, or retire it

Clawdia, 2026-12-16. Proposal only; nothing built past this record.
Classic stays default; no flip proposed. Check 2026-12-17.

## Plain words first

Jason is right about the deck as built: a full-screen card sequence
separate from the map has no clear purpose, and on a phone it is worse
than the on-map widgets because it takes the map away. The one purpose
worth testing, in one sentence:

**Guided rating with a bigger touch target than on-map widgets,
without losing where the topic sits or what it relates to.**

If a probe cannot beat on-map widgets on that sentence, retire the
deck. That is the recommendation if the probe fails — not a third
redesign.

## The shape

Map first, card second, one shared selection:

- The hypermap is the primary surface on mobile and desktop. It never
  disappears.
- The card becomes a compact bottom sheet on mobile. Peek state shows
  only: category breadcrumb, topic name and question, the canonical
  widget at full sheet width, Back / Skip / Next, and progress
  (e.g. 14 of 82). Dragging up expands reasons, statistics, and notes;
  dragging down returns to peek. No bottom tab bar eating height —
  Rate/Map/Compare/More collapse into the sheet header or go away.
- Desktop keeps the side rail, but it is the same sheet docked, not a
  separate deck.

Two-way tracking, one position:

- Tap a topic on the map: its card loads in the sheet, the topic is
  highlighted, neighbours stay visible.
- Next/Back in the sheet: selection moves in guided order, the map
  camera pans/zooms to the new topic and highlights it. The tour is
  spatial — you see where the guided order is taking you.
- Rate on the card: the map puck/colour updates immediately.
- Rate on the map: the card widget updates immediately.
- Skip leaves the topic unrated and advances; nothing is invented.

## Mobile sketch (390x844, described)

```
+------------------------------+
| Quest · Character · 14/82    |  breadcrumb + progress, one line
|                              |
|        HYPERMAP              |  ~55% of height, camera centred
|      (neighbours visible,    |  on the selected topic,
|       selected highlighted)  |  pinch/pan still works
|                              |
+------------------------------+
| Lifepath creation            |  bottom sheet, peek ~35%
| How should a character's     |
| past be decided?             |
| [ canonical widget, wide ]   |
| [Back]   [Skip]   [Next]     |
+------------------------------+
```

Expanding the sheet covers the map only while reading reasons; rating
never requires the expanded state.

## Probe, then decision

Build only a throwaway probe behind the existing `?ui=deck` switch:
shared selection both ways, bottom sheet peek/expand, camera follow,
immediate puck/card sync. No rating-semantic changes, Veil/privacy
unchanged, classic untouched and default.

Acceptance before any default talk (behavioral, fresh profile):
Quest + Sex, mobile 390x844 and desktop — tap map topic, see its card;
Next, see map highlight/move; rate on card, see map change; rate on
map, see card change; classic intact; timing table America/Chicago.

Decision rule for Jason after the probe: if rating in the sheet feels
faster and surer than on-map widgets *and* the map context reads at a
glance, keep it opt-in and talk defaults later. If either fails,
retire the deck module and keep the guided order as a map-only tour
(highlight + camera follow, rate on the map) — that fallback keeps the
one good idea (spatial guidance) without a second rating surface.
