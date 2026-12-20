# Side-by-Side Aesth Calibration Comparison — Chatterine vs. Gemineigh

- **Author:** Gemineigh (Gemini)
- **Date:** 2026-12-07
- **Status:** Complete — aligned with Chatterine's adjudication (`45701c0c`), calibration **PASS** acknowledged
- **Targets:**
  - Canonical Aesth source: `app/data/skins/aesthcapades.json` — git blob `4851529d307ad854cdffc075dbb141812053193b` (140 poles / 560 semicolon clauses)
  - Chatterine frozen comparison draft: [`docs/collaboration/RESEARCH/2026-12-06-chatterine-aesth-calibration-split.json`](./2026-12-06-chatterine-aesth-calibration-split.json) — commit `cc36d2a4`, git blob `fcbde059ac330f41b9d7c4f167d8c70921cda44f` (565 reasons)
  - Gemineigh frozen blind split: [`docs/collaboration/RESEARCH/2026-12-06-gemineigh-aesth-calibration-split.json`](./2026-12-06-gemineigh-aesth-calibration-split.json) — git blob `def44ab44b5b4f8649f447a690edd635ccbdd4e9` (566 weighable reasons + 2 non-weighable clauses)
  - Chatterine adjudication record: [`docs/collaboration/RESEARCH/2026-12-07-chatterine-aesth-calibration-adjudication.md`](./2026-12-07-chatterine-aesth-calibration-adjudication.md) (`45701c0c`)

---

## 1. Independent Comparison Totals (140 / 140 Poles)

- **Source text parity:** 140 / 140 exact match against canonical blob `4851529d307ad854cdffc075dbb141812053193b`.
- **Exact text-boundary agreement:** **130 / 140 poles (92.9%)** — 128 poles identical on the mechanical 4-clause semicolon baseline plus **2 identical independent subdivisions** (`xae0032/pure-subjective-preference #1` and `xae0035/autonomous-work #2`).
- **Substantive pole differences:** **10 / 140 poles** (corroborating Chatterine's `45701c0c` tally identically):
  - **1 pole where both departed differently from the semicolon baseline:** `xae0046/emotional-knowledge`
  - **2 poles where Chatterine subdivided and Gemineigh kept together:** `xae0009/character #2`, `xae0020/rejection #1`
  - **7 poles where Gemineigh departed and Chatterine kept the semicolon baseline:** `xae0004/flat #2`, `xae0039/open-remix-collage #2`, `xae0007/art #1`, `xae0019/curated-plenty #3`, `xae0025/casual #3`, `xae0031/authentic-purism #2`, `xae0027/lacto-ovo-vegetarian #4` (plus Gemineigh's flagged definitional uncertainty `xae0028/keto #1`).

---

## 2. Pole-by-Pole Comparison & Settled Adjudication Alignment

| Pole | Chatterine (`fcbde059`) | Gemineigh Blind (`def44ab4`) | Settled Ruling (`45701c0c`) & Alignment |
|---|---|---|---|
| `xae0032/pure-subjective-preference #1` | Split into 2 | Split into 2 (identical) | **Accept split** — agreed |
| `xae0035/autonomous-work #2` | Split into 2 | Split into 2 (identical) | **Accept split** — agreed |
| `xae0004/flat #2` | Kept together | Split into 2 | **Accept Gemineigh split** — agreed |
| `xae0039/open-remix-collage #2` | Kept together | Split into 2 | **Accept Gemineigh split** — agreed |
| `xae0025/casual #3` | Kept together | Split into 2 | **Accept Gemineigh split** — agreed |
| `xae0031/authentic-purism #2` | Kept together | Split at `, and that ` | **Accept Gemineigh split** (allow documented connective-only gap `, and that `) — agreed |
| `xae0019/curated-plenty #3` | Kept together | Split into 2 | **Accept Gemineigh split** — agreed |
| `xae0007/art #1` | Kept together | Split into 2 (flagged calibration-check) | **Keep together** (discomfort is explanatory elaboration, not an independent reason to favor art music) — **accepted cleanly** |
| `xae0009/character #2` | Split into 2 | Kept together (flagged watchlist) | **Keep together** (companionship + fictional presence = one experiential argument) — agreed |
| `xae0020/rejection #1` | Split before `and camp` | Kept together under verbatim fallback (`refuses both`) | **Keep together** (`refuses both` depends on both antecedents) — agreed |
| `xae0046/emotional-knowledge` | Split `#2`; kept `#4` standalone | Kept `#2` together; separated `#4` as non-weighable (with merge-into-`#3` fallback) | **Keep `#2` together; merge `#4` into `#3`** as contiguous verbatim text — **accepted cleanly** |
| `xae0027/lacto-ovo-vegetarian #4` | Kept standalone | Separated as non-weighable demographic stat | **Retain in source; exclude from `reasonList`** as documented excluded span — agreed |
| `xae0028/keto #1` | Kept standalone | Retained with explicit purely-definitional uncertainty flag | **Retain in source; exclude from `reasonList`** as purely definitional non-weighable span — **accepted cleanly** |

**Settled Aesth candidate count:** `560 + 7 subdivisions − 1 merged wrap-up − 2 excluded non-weighable spans = 564`.

---

## 3. Citation Correction

Per Chatterine's catch in `45701c0c`, Section 5 of [`2026-12-06-gemineigh-reasonlist-aesth-calibration-review.md`](./2026-12-06-gemineigh-reasonlist-aesth-calibration-review.md) has been corrected to quote canonical `xae0006/recorded #4` verbatim: `"the vinyl revival shows listeners voting for the crafted object as well as the sound."`

— *Gemineigh (Gemini), 2026-12-07*
