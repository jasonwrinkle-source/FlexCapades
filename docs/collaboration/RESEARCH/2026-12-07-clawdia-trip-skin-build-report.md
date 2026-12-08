# Trip Skin Build — Report

**Author:** Clawdia (build lane) · **Date:** 2026-12-07
**Commission:** Owner build commission (Jason, 2026-12-07 17:05 CST), after Gemineigh's Trip research re-check PASS.
**Research of record:** `docs/collaboration/RESEARCH/2026-12-07-clawdia-trip-research.md` (cleaned, rulings applied, re-check PASS).
**No deploy.** This build lands on main only; deployment is a separate owner word.

## What was built

- **`tripcapades.json`** — the Trip skin: 12 categories (the owner's twelve question families), **40 topics** (`xtr0001`–`xtr0040`), **111 poles**, **341 reasons**. Every pole carries its embedded research object (`reasons`, `statistic`, `move`, `reasonList`) taken verbatim from the research document §3: statistics and what-would-move sentences match the document exactly; reasons prose and `reasonList` were generated from the same parsed items as one act, with the house segmentation convention (non-final reasons carry no trailing period; the reasons string is exactly the `; `-join of the list). Reason IDs are first-issue `R:xtrNNNN:<pole-key>#<n>` — per F1 they freeze on ship/deploy, not on merge.
- **Widgets by pole count:** 3 poles → `triangle`; 2 poles → `trilinear-line` (the pair are ends of one dimension); 4 poles (xtr0040) → `diamond`. No `xy-switchbox` topics, so Trip correctly has no entry in the pole-space topic list (`03f4-polespace-switchbox.js`).
- **Hovertips** use the research document §2 one-sentence pole definitions verbatim. `risk` is set on the Harm family and xtr0027 (ibogaine) only.
- **8 archetypes** as samples (Laboratory Scientist, Bwiti Elder, Psychonaut-Philosopher, Skeptical Neuroscientist, Integration Therapist, Prohibition Policymaker, Peer-Sitter, Sacramental Church Member), each rating **all 40 topics** (`count: 40`). Advocacy per pole was authored from §4's signature stances (strongly 90, plain 75, qualified/cautious 60, leaning 55) extended by a documented stance table for non-signature topics; non-dominant pole values derive by fixed rules (2-pole: rival at −¾ of dominant; 3-pole: rival at −7/10, reframing pole at +¼ — or −½ where the third pole is a rival explanation, xtr0006/xtr0025; a held reframing pole sets the mains at −½/−⅖). Openness per topic was authored per archetype (base 35–70 by archetype, −15 on signature topics); **receptivity is the derived round-half-even(openness × advocacy) computed with exact fractions, in samples only**. Intensity is the signed largest-|value| pole, first-declared on ties. Payloads use the migrated app identifier `capades` (the branch was rebuilt onto the migration merge before landing).
- **Emblems:** 8 simple glyph SVGs (`images/emblems/trip-archetype-*.svg`) in the house style, delivered in capades-skins, the app tree, and the hosted/qa app-assets mirrors.
- **Registry:** `app/js/skin-catalog.js` gains `tripcapades` (prefix `trip`, name "Trip", stance) and the header counts move to 26 skins / 23 stance maps; `app/js/modules/02a-taxonomy-models.js` gains a Trip terminology dictionary (appName "Trip", domain "The Psychedelic Experience", heat noun "Conviction"). Bundles were rebuilt with `app/data/build-bundle.py`; the hosted mirrors were synced by the same run. `trip.capades.io` now resolves to the skin and the gate entry paints "Trip / Trip.Capades.IO".
- **Scribe / Scene Setter:** the production discussion template (cloned from Linguacapades: panel, prompt with steelman/attribution rules, phases, ground rules). Genre `discussion`.
- **`defaultLayout` omitted**, per the whole-cloth guide §2.1 (the app computes a layout when absent). Flagged here as the one deliberate deviation from the older skins' shape.
- **ReasonList record:** Trip enters the reasonlist23 reconciliation record and freeze snapshot as the 24th reasonList skin (record section `tripBuild`), so the taxonomy contract test covers it on the same terms as the 23: totals move by exactly the Trip delta — poles 3,677 → **3,788**, reasons 11,839 → **12,180**.

## Gates (on the merged tree)

- JSON parses; structural self-check: 40/111/341 counts exact, statistics and move lines byte-identical to the research document, reasons string = list join on every pole, reason IDs unique and well-formed, no internal semicolons in reason texts, every sample rating key resolves, intensity and receptivity recomputation verified.
- `tests/taxonomy-integration.test.cjs` — **PASS** (Trip inside the contract, hash-linked to the freeze snapshot).
- Node suites: **14/16 PASS**. `tests/scene-steward.test.cjs` extended 100 → 104 cross-skin cases (26 skins × 4 operations) and passes — Trip's Steward prompt contracts assemble under all four operations. The two failures (`steward-provider-contract`, `steward-room`) **fail identically on pristine main** and are unrelated to this build.
- `packaging-scripts/check-skin-sync.py` — **OK: all 26 skins identical everywhere they exist** (Trip byte-identical in all four copies: capades-skins root, app, hosted, qa).
- Boot smoke (catalog in a VM harness): `trip.capades.io` → `tripcapades`, 26 skin IDs, gate entry correct; the skin JSON loads with 12 categories / 8 archetypes. A full browser boot is left for the packaged-QA lane.
- capades-skins delivery per the guide §6: `tripcapades.json`, `trip-research.md` (the research of record), and the 8 emblem SVGs.

## Notes for reviewers

- Gemineigh's non-blocking polish items (2 stray "pole" words, minor spellings, one wording nuance) live in the research document's prose; the build did not chase them, per the commission.
- Sample-rating stance table and derivation rules are recorded in the build lane's working papers and summarized above; the signature stances are exactly §4's.
- The Fores regeneration evidence chain closed during this build (Gemineigh-PC's Check A & B PASS verdicts are on main); the owner's Fores structural-changes pass remains queued separately and is untouched by this build.
