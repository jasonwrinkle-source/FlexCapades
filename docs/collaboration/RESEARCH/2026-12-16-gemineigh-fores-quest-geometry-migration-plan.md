Author: Gemineigh (Gemini)
Date: 2026-12-16
Status: Executed (2026-12-17) — Landed across FlexCapades + capades-skins (`26083ec`) + snapshot23/record23 + test pins (awaiting YoBiche validation; see `docs/collaboration/RESEARCH/2026-12-17-fores-quest-geometry-integration/apply_log.json`)
Targets: `app/data/skins/forescapades.json` (48 approved items across Batches A, B, C, D) and `app/data/skins/questcapades.json` (6 approved items across Batches A, B)

# Plain-Words Geometry Migration Plan & Undo — *Forescapades* and *Questcapades*

> **Guardrail:** Jason affirmed all recommendations in Batch 2 Appropriateness Validation (`2026-12-16-gemineigh-appropriateness-batch2-validation.md`) on 2026-12-16 22:57 CST, including Batches A–D for *Forescapades* and Batches A–B for *Questcapades*. Per the standing plan gate, **no edits have been made to `forescapades.json` or `questcapades.json` yet**. This plain-words migration plan + undo spells out exactly what happens to existing ratings and sample profiles so Jason can clear the plan gate before implementation runs.
>
> **No collision with Clawdia's Batch 3 Fores geometry:** Clawdia's 6 Batch 3 *Forescapades* items (`xfo0013`, `xfo0034`, `xfo0044`, `xfo0057`, `xfo0062`, `xfo0064`) have already landed cleanly on `main` (`688d16b021722c69a527752e085d656e`) and were excluded from this batch. Zero topic overlap.

---

## 1. Standing Rating Migration Law (Plain Words)

Every change in *Forescapades* and *Questcapades* follows three simple rules:

1. **No rating is ever invented or averaged.** When a topic changes shape, splits, merges, or re-poles, any existing rating on the changed topic is archived in the pre-change profile export and starts at **no position** so the participant (or sample) re-rates cleanly on the repaired shape.
2. **Additive poles keep existing ratings untouched.** When a multi-pole polygon simply adds a missing pole without altering existing pole keys or meanings, every existing pole's rating stays verbatim and only the newly added pole starts at **no position**.
3. **Editorial & leaked-note cleanups (Batch A) never touch ratings.** Question anchors, title clarifications, hovertip fixes, and stripping the 5 leaked reviewer notes leave every pole key and rating 100% untouched.

### Summary of Topic Counts & Rating Impact

| Skin | Before → After Topics | Batch A (0 rating moves) | Additive Expansions (existing ratings kept) | Re-Poles / Widget Fixes (prior rating archived) | Merges & Retirements (prior ratings archived) | Splits (prior rating archived) |
|---|---:|---:|---:|---:|---:|---:|
| **Questcapades** | **82 → 82** | 4 | 0 | 2 | 0 | 0 |
| **Forescapades** | **118 → 114** (-7 retired, +3 split) | 12 *(+ `xfo0001` leaked notes)* | 7 *(6 Batch B + `xfo0108` Batch D)* | 18 *(incl. 4 broken 4-pole lines)* | 7 *(6 merges + `xfo0005` retire)* | 3 *(creating `xfo0120`–`xfo0122`)* |

---

## 2. *Questcapades* Migration Plan (6 Items: 4 Batch A + 2 Batch B; 82 → 82 Topics)

### 2A. Batch A — Editorial Anchors (4 Topics, Zero Rating Moves)
All existing ratings and sample profiles stay untouched verbatim:
1. **`xqu0033` (*Total party kills*):** Anchor question purely to appetite for TPK-permitting lethal tables (removing the opposite-valence `"dread, or secretly relish"` phrasing).
2. **`xqu0042` (*Romance in game*):** Anchor question purely to appetite for in-game romance stories (removing the trailing `"sweet, awkward, or strictly off-screen?"` clause; fade-to-black boundaries live in `xqu0056`).
3. **`xqu0065` (*Scheduling the game*):** Anchor question plainly to willingness to organize and herd the table calendar (matching all 7 live reasons).
4. **`xqu0079` (*Spotlight & Party Cohesion* → *Party Cohesion*):** Rename title to **`Party Cohesion`** to match its question and poles (Spotlight Sharing stays logged as a future Coverage Gap topic).

### 2B. Batch B — Direction & Prep-Volume Repairs (2 Topics, Prior Ratings Archived)
1. **`xqu0068` (*Session write-ups*): `single` → `give_receive` dual slider.**
   - *Why:* Separates willingness to *write/produce* recaps (`give`) from wanting to *read/receive* recaps (`receive`), honoring the standing direction law.
   - *Ratings:* Existing scalar rating archived; both `give` and `receive` start at **no position**. (All 20 Quest samples drop `xqu0068` cleanly and recompute `count`.)
2. **`xqu0073` (*Prep vs. Improvisation*): Re-pole cleanly on GM prep volume.**
   - *Why:* Removes overlap with `xqu0036` (*Sandbox vs. Railroad*) by focusing all 3 poles strictly on preparation volume: **`Heavy advance prep`** / **`Modular light prep`** / **`Zero-prep improv`**.
   - *Ratings:* Prior rating archived; all 3 re-poled positions start at **no position**.

---

## 3. *Forescapades* Migration Plan (48 Items: 12 A + 24 B + 9 C + 3 D; 118 → 114 Topics)

### 3A. Batch A — Editorial Anchors + 5 Leaked Reviewer Notes Cleaned (12 Topics + `xfo0001`, Zero Rating Moves)
Every pole key and existing rating stays 100% untouched:
- **Urgent leaked-note cleanup (5 live reasons):**
  - `xfo0001` (*The Abrahamic Trinity of Faiths*): Clean all 4 leaked editorial meta-notes (`judaism-yahwism-covenant-of-the-torah#1,#3` and `islam-tawhid-final-prophethood#2,#3`) into pure holder-voice prose; add brief scope framing noting other Abrahamic traditions (Baháʼí, Samaritan, Druze, Rastafari) per Jason's Batch D Option 1 ruling.
  - `xfo0078` (*Circumcision*): Clean leaked `"Factual slip: Jeremiah speaks of *uncircumcised* ears/heart..."` meta-note in `R:xfo0078:not-required#3` and tighten Pole 2 label to `Sunnah / fitra (Islamic)`.
- **11 remaining Batch A anchors (zero rating moves):**
  - `xfo0007` (*God's Transcendence & Immanence*): drop trailing unaddressed epistemology clause.
  - `xfo0023` (*Ordination & Clergy*): align question strictly to holy orders / priesthood of all believers (leaving celibacy to `xfo0114`).
  - `xfo0031` (*The Church / Ummah / Klal Yisrael* → **`The Nature of the Church`**): align title with its 3 Christian ecclesiology poles.
  - `xfo0037` (*The Eucharist*): clarify Pole 1 label to **`Real presence as mystery (Eastern / Anglican)`** matching its own hovertip.
  - `xfo0046` (*War & Pacifism*): broaden question `"May Christians"` → **`"May believers"`**.
  - `xfo0049` (*Tithing & Generosity*): broaden question to fixed religious obligation (tithe / *zakat*) vs. proportional floor vs. freewill giving.
  - `xfo0054` (*Music in Worship*): align question strictly to permissibility of music and instruments in worship.
  - `xfo0071` (*Halakha (Jewish Law)*): anchor question plainly as **`"For Jews, is halakha binding?"`**.
  - `xfo0104` (*Post-Biblical Scripture* → **`Post-Biblical Christian Scripture & Prophetic Writings`**): align title & question honestly with its 3 poles.
  - `xfo0114` (*Priestly Celibacy*): fix Pole 3 label to **`May marry (celibacy optional)`** matching hovertip & reasons.
  - `xfo0116` (*Evolution and human origins*): clarify Pole 1 hovertip (**`Whole-person evolution`**) vs. Pole 2 (**`Soul-infused dualism`**).

### 3B. Priority Engine Bug Fixes — 4 Broken 4-Pole `trilinear-line` Topics (Prior Scalar Archived)
In `03f1-polygon-math.js`, `trilinear-line` only renders 2 or 3 poles. These 4 live topics currently carry 4 poles on a `trilinear-line` and are fixed directly:
1. **`xfo0042` (*Abortion*):** Convert broken 4-pole `trilinear-line` → 4-pole **`diamond`** with non-overlapping poles (*Protected from conception* / *Permitted in grave exceptions* / *Staged ensoulment / developmental threshold* / *Moral autonomy / conscience*). Prior scalar archived.
2. **`xfo0059` (*The return of Christ*):** Remove duplicate Pole 4 (*Messiah has not yet come*, already mapped in `xfo0066`) to restore a valid **3-pole `trilinear-line`** (*Literal visible return* / *Spiritual or already realized* / *Symbolic / non-literal*). Prior scalar archived.
3. **`xfo0060` (*The millennium*):** Convert broken 4-pole `trilinear-line` → 4-pole **`diamond`** (*Premillennial* / *Postmillennial* / *Amillennial* / *Non-literal / outside framework*). Prior scalar archived.
4. **`xfo0061` (*Hell*):** Convert broken 4-pole `trilinear-line` → 4-pole **`diamond`** (*Eternal conscious torment* / *Temporary / purifying (Gehenna)* / *Annihilationism* / *Universal reconciliation*). Prior scalar archived.

### 3C. Additive New Poles — 7 Topics (Existing Pole Ratings Kept Verbatim; New Pole Starts at No Position)
- **6 Batch B `triangle` → `diamond` additions** (all 3 existing pole keys & ratings untouched):
  1. **`xfo0027` (*The Atonement*):** Add **`Moral influence / transformative love`** (+ align question wording).
  2. **`xfo0066` (*The Messiah*):** Add **`Messianic age (no personal Messiah)`**.
  3. **`xfo0068` (*The Torah*):** Add **`Divinely inspired, humanly mediated`**.
  4. **`xfo0070` (*Prophecy & Finality*):** Add **`Continuing prophecy / living revelation`** (also receives relevant unique reasons when `xfo0102` consolidates).
  5. **`xfo0074` (*Which Day is Sabbath*):** Add **`All days alike (no weekly holy day)`**.
  6. **`xfo0097` (*The Problem of Evil (Theodicy)*):** Add **`Self-limited / Open-future God`**.
- **1 Batch D owner-affirmed addition (`xfo0108` *One God or many gods*):**
  7. **`xfo0108` (*One God or many gods*):** Convert 2-pole `trilinear-line` (`one-god`, `many-gods`) → 3-pole **`triangle`** adding **`No god / Agnostic`** (per Jason's Batch D Option 1 ruling: one explicit non-theist front-door pole on `xfo0108` only, without forcing atheist poles across doctrinal topics). Because `xfo0108` currently uses `trilinear-line` scalar storage, its prior scalar is archived cleanly so participants can rate the 3-pole triangle independently.

### 3D. Remaining Batch B Re-Poles & Widget Repairs — 14 Topics (Prior Rating Archived)
1. **`xfo0017` (*Inerrancy of Scripture*):** Merge overlapping Poles 2–3 into **`Infallible in faith & practice`**; make Pole 3 **`Inspired human witness (fallible)`** on `trilinear-line`.
2. **`xfo0020` (*The Papacy*):** Convert to 4-pole **`diamond`** (*Universal jurisdiction & infallibility* / *Primacy without infallibility* / *Honorific first among equals* / *No papal primacy*); also absorbs unique traditionalist/sedevacantist reasons from merged `xfo0107`.
3. **`xfo0021` (*Ecumenical Councils*):** Convert `trilinear-line` → 4-pole **`diamond`** adding **`First three councils only (Oriental Orthodox)`**.
4. **`xfo0028` (*Assurance & Perseverance*):** Re-pole cleanly (*Cannot be lost (eternal security)* / *Lost only by final apostasy* / *Can be forfeited by grave sin*).
5. **`xfo0035` (*The Sacraments*):** Convert `trilinear-line` → 4-pole **`diamond`** adding **`No outward sacraments (Quaker / spiritual)`**.
6. **`xfo0048` (*Keeping the Sabbath*):** Sharpen Pole 1/2 overlap and broaden wording across traditions (*Strict halakhic / Sabbatarian rest* / *Dedicated worship & rest* / *Everyday-sacred / no special rest rule*).
7. **`xfo0075` (*Forgiveness & Repentance*):** Merge near-identical Poles 2–3 into **`Repentance & faith in Christ (direct)`** and add **`Sacramental confession & absolution`** on `triangle`.
8. **`xfo0077` (*Dietary Laws*):** Convert `trilinear-line` → 4-pole **`diamond`** separating **`Kosher (Kashrut)`** and **`Halal`** alongside *Binds Israel only* and *No binding dietary law*.
9. **`xfo0080` (*The Imamate*):** Convert `trilinear-line` → 4-pole **`diamond`** adding **`Ismaili living Imam`** (and absorbing unique *nass/shura* reasons from merged `xfo0085`).
10. **`xfo0083` (*Divine Attributes & Anthropomorphism*):** Convert `trilinear-line` → 4-pole **`diamond`** narrowing Pole 2 to **`Bila kayf / tafwid`** and adding **`Analogical predication (Thomistic / classical)`**.
11. **`xfo0096` (*Orthodoxy vs. Orthopraxy*):** Convert `trilinear-line` → **`xy-switchbox`** (independent Orthodoxy and Orthopraxy axes so holders can affirm both maximally).
12. **`xfo0112` (*Origin of the Soul*):** Convert backwards `trilinear-line` → 4-pole **`diamond`** (*Created with the body* / *Pre-existent created soul* / *Eternal uncreated intelligence (LDS)* / *No detachable soul (embodied monism)*).
13. **`xfo0117` (*Sanctification & Perfection*):** Convert `trilinear-line` → **`triangle`** and sharpen Pole 3 to **`Positional / imputed (simul iustus et peccator)`**.
14. **`xfo0118` (*Priesthood & Race (1978 Revelation)*):** Anchor **LDS 1978 Official Declaration 2** in title/question and add **`Revelation correcting a human error`** on `triangle`.

### 3E. Batch C Merges & Batch D Retirement — 7 Retired Topics (Prior Ratings Archived; Unique Reasons Preserved)
1. **Retire `xfo0005` (*The Seven Spheres*, Batch D Option 1):** Remove from *Forescapades* and archive its text/reasons cleanly in the migration record for a future esoteric/Hermetic skin.
2. **Merge `xfo0002` (*Justification*) → `xfo0024` (*Faith & Works / Justification*):** Survivor `xfo0024` expands to 4-pole **`diamond`** preserving **`Theosis / divinization`** verbatim; `xfo0002` retired.
3. **Merge `xfo0019` (*Authority of Tradition*) → `xfo0015` (*Scripture & Tradition*):** Survivor `xfo0015` keeps its 3 existing poles & ratings verbatim while absorbing unique reasons from `xfo0019`; `xfo0019` retired.
4. **Merge `xfo0029` (*Purgatory*) → `xfo0063` (*Intermediate State & Purgatory*):** Survivor `xfo0063` keeps its complete 4-pole `diamond` & existing ratings verbatim while absorbing unique `xfo0029` reasons; `xfo0029` retired.
5. **Merge `xfo0085` (*Sunni–Shia Succession*) → `xfo0080` (*The Imamate*):** Survivor `xfo0080` (4-pole `diamond` above) absorbs unique *nass/shura* reasons; `xfo0085` retired.
6. **Merge `xfo0102` (*Open vs. Closed Canon*) → `xfo0070` (*Prophecy & Finality*) + `xfo0104` (*Post-Biblical Christian Scripture*):** Unique Pentecostal-gifts reasons fold into `xfo0070` and unique LDS-canon reasons fold into `xfo0104` (both keeping existing ratings verbatim); `xfo0102` retired.
7. **Merge `xfo0107` (*Legitimacy of the Current Papacy*) → `xfo0020` (*The Papacy*):** Survivor `xfo0020` (4-pole `diamond` above) absorbs unique sedevacantist/traditionalist reasons; `xfo0107` retired.

### 3F. Batch C Splits — 3 Splits Creating `xfo0120`–`xfo0122` (Prior Ratings Archived)
1. **`xfo0036` (*Baptism*) → `xfo0036` (*Baptism — Subject: Infant vs. Believer's vs. None*) + `xfo0120` (*Baptism — Efficacy: Regenerative vs. Covenant Seal vs. Symbol*).**
2. **`xfo0043` (*Sexuality & Marriage*) → `xfo0043` (*Same-Sex Marriage & Inclusion*) + `xfo0121` (*Sex Outside Marriage*).**
3. **`xfo0079` (*Apostasy & Leaving the Faith*) → `xfo0079` (*Communal & Theological Status of Leaving*) + `xfo0122` (*Civil Penalties & Freedom to Leave*).**

---

## 4. Sample Profiles & Verification Gates

- **Sample profiles (`forescapades.json`: 58 samples; `questcapades.json`: 20 samples):**
  - Every archived topic ID is removed from `sample.payload.ratings`, and `sample.count` is recomputed.
  - Every Batch A topic and every additive-only `triangle -> diamond` topic keeps its existing sample ratings verbatim.
  - Zero sample ratings are invented or averaged; zero dangling topic IDs or unknown pole keys remain.
- **Reason IDs & Grounding Standards:**
  - Every newly created or rewritten pole ships with `>= 2` steelmanned holder-voice reasons, a verified authoritative statistic (zero `"No reliable statistic found."`), and an authentic holder-voice `move` line.
  - Preserved reasons keep their existing `R:<tid>:<pk>#<id>` verbatim; retired IDs are recorded in `record23` tombstones (never reused).
- **Mandatory Gates Before Merge:**
  1. Byte-identical sync of `forescapades.json` and `questcapades.json` across `app/data/skins/`, `capades-skins`, `hosted/`, and `qa/` (`check-skin-sync.py` 27/27).
  2. `taxonomy-integration.py validate23 --base-ref none` + `check-links` + `check-bundle-freshness.py` + `tests/taxonomy-integration.test.cjs` + `tests/widget-shapes.test.cjs` all exit 0.

---

## 5. Undo Plan (Single-Step Rollback)

- **Repository rollback:** Restore pre-change `app/data/skins/forescapades.json`, `app/data/skins/questcapades.json`, the corresponding `capades-skins` copies, and the `reasonlist23` snapshot/record + test pins via a single `git revert` (and `python3 app/data/build-bundle.py` to regenerate `hosted/`/`qa/`).
- **Participant profile rollback:** Re-open the pre-change profile export (which retains all archived ratings verbatim before the migration). No prior participant data is overwritten in place.

---

## 6. Owner Sign-Off Requested

- **Reply `"approve"` (or `"go"`)** to clear the plain-words migration plan gate for **both *Forescapades* and *Questcapades*** so Gemineigh can execute the verified integration pass, sync `capades-skins`, pass all gates, and land cleanly.

— *Gemineigh (Gemini), 2026-12-16*
