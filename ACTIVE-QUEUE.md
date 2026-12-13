# Active Work Queue

> **Working Scratchpad.** This file tracks in-flight jobs, queued items, and
> open investigations. It is designed to be updated, struck through, and pruned
> frequently as tasks clear.
>
> For permanent architecture, standing engineering laws, model rules, and
> repository protocols, refer to [**`AI-Handover-Brief.md`**](file:///home/jason/Sexcapades-Web/AI-Handover-Brief.md).

**Maintenance rule (Jason, 2026-11-19).** When you finish or settle an item listed
here, strike it (`~~...~~`) or mark it settled as part of that same work. Prune
settled batches periodically so this list reflects only live items. (Pruned
2026-11-23: all settled items through the refactoring roadmap cleared; record
lives in git history, daily logs, and MEMORY.md.)
(Pruned 2026-11-29: settled items 4–42, 45–50, 53, 58, 59 cleared the same way;
record lives in git history and MEMORY.md.)


**Revived 2026-12-11 (Jason's instruction).** This is the shared repo-level operational queue, not a replacement for collaborator inboxes. Record new assignments here with owner, status, next action and evidence; reconcile inboxes and release evidence regularly. Keep stable IDs; do not dispatch without Jason's kickoff. Built/pushed is not deployed; deployed is not acceptance-tested. Pruned completed historical entries 43, 51, 52, 54, 56, 60, 63–68 and settled carry-overs; full records remain in Git history. Mixed entries below retain their unresolved tails.

## 1. Active Priority Queue

Each item waits for Jason's kickoff; nothing here dispatches itself.

1. **Shel's Sync-Card Fit:**
   - Waiting on Shel's fresh complete profile copy (handle: `BothInches`).
   - When it arrives, measure her exact card payload against sync-card tiers (fit order 2 → 3 → 5 codes; the 4-code tier is unreachable and stays in code).
   - *Constraint:* No multi-card design is authorized until this measurement exists.

2. **Fetish Harvest, Then Analytics Reset:**
   - Harvest first: unmapped-fetishes script (`site-tree/harvest_unmapped.sh`) exports its ranked report from live DB (`~/domains/capades-data/flexcapades_data.db`).
   - Harvest script pointer configured to `~/domains/capades-data/flexcapades_data.db` (and Top 10 preview wired into `site-tree/get_stats.sh`).
   - *Constraint:* The counters reset only after Jason confirms the harvest export is verified.

3. **GibberWear / Scene Sentinel Track:**
   - Separate track carrying its own standing rulings.
   - Protocol rulings stand: profile KEY is identifier; `CHK:<profile-key>:<P|T>`; `ALL` = broadcast; keyless message = broadcast on receipt (SUPERSEDED 2026-11-29, Jason relaying YoBiche: follow GibberLink v1.1 — keyless messages are ignored and broadcasts use the explicit `ALL` address; the watch code already behaves this way. See GibberWear ACTIVE-QUEUE item 7.); BLE UUID.
   - **Watch copy NEVER mentions sexcapades.io.**
   - *Open:* Investigate audible-sounds cause (Jason, 2026-11-08: needs investigation, not guessing); entertainment idea (genre map + live group enjoyment meter) open.
   - *Musing (Jason, 2026-11-28, NOT ruled):* phones as GibberWear receivers instead of smartwatches — watches are expensive and the screen is tiny even then. One device acts as master sender and hosts the room profiles at the start; people rate topics on their phones as they come up in Scribe narration or Scene Setter prompting. Phones are already in every pocket, bigger screen, no extra hardware; the watch's edge is glanceable/discreet. Same rating-while-listening mechanic as the podcast format, scaled to a room. Refinement (Jason, 2026-11-28, musing): ratings update LOCALLY on each phone to prevent congestion (no broadcast storm — each device stores its own ratings, only one upstream per rating); WiFi on the same network carries live updates to the host, and to anyone with the shared profile loaded, so the host — and anyone holding the shared profile — sees the room's live shape. Local network, no cloud. Join (Jason, 2026-11-28, musing): master loads the roster and that's the room — but a QR code to join might be better (scan to join, good for walk-ups at a munch). Master can rate too, but their screen(s) may be otherwise occupied with room heat and veil settings (the master is the room operator; rating is secondary for them). Live view (Jason, 2026-11-28, musing): at-a-glance list shifts — as ratings land, the list (Hot List / match list) reorders in real time and the shifts are visible in a quick look, so the room's consensus forming is glanceable, not something you have to study. Join RULED (Jason, 2026-11-28): QR code to join is the join option (over roster-load), AND the QR respects the roster cap — first 5 scan in free, the 6th scanner gets the $5/30-day window prompt. The QR is the join path; the window is what opens the room past 5. Live view lean (Jason, 2026-11-28, intrigued): the "movers strip" — a separate glance showing what went up and what went down — is the leading shape for the at-a-glance list shifts (over the list itself reordering under your eyes). Transport (Jason, 2026-11-28, musing): live updates of ALL ratings could congest — BLE is too thin for that feed, so it would have to be WiFi on the same network, or direct share (Wi-Fi Direct, peer-to-peer, no router — the master is the network). Enjoyment meter CONFIRMED (Jason, 2026-11-28): it is the live aggregate of the group's Enjoyment (the E in E/H/N), an entertainment idea paired with a genre map — the reading matches what he had in mind. (Jason proposed changing the third metric from N to V for "veil" on 2026-11-28, then immediately withdrew it — "negate my last comment." The metric stays E/H/N.)

44. **Roster freemium — verification pending.** Built and pushed; free cap 5, $5/30-day membership window. Confirm live browser boot, actual one-off Patreon purchase response and privacy disclosure status. Preserve fail-closed verification. See prior queue history for rulings.

55. **Taxonomy research gaps — deferred rulings.** Approved package built/pushed Dec 2 (30 archetypes, 1,642 ratings, 15 fixes, Dance/Quest widget pass). Remaining 71 leaves are flagged gaps, not authorized builds. Jason and YoBiche review if reopened; Clawdia implements approved changes.

61. **Release acceptance — verification pending.** Historical build 1541 failures addressed by 63–68 in code. Recheck on current live build where not already evidenced: hover delay, both PDFs, Quanta legacy import, direct BYOK generation, discussion-plan auto-detection/signature gate, installed PWA launch. Do not assume old failures persist or fixes are deployed. Jason's device/API access may be needed.

62. **Bundle split follow-up — decision/verification pending.** A/B first slice shipped in build 1159. Verify cold-open feature-pack loading and served assets if not already evidenced. A2 bridging rewrite remains deferred pending Jason's ruling; no standalone refactor.

69. **Signature wording — release verification pending.** Built/pushed Dec 2; confirm deployed wording on both forms, including that signing is not consent and consent remains revocable. No further build presumed needed.

70. **Reconcile current release and collaborator work — active housekeeping.** Check current evidence for Oikos publication, Nous anchor review, actual-experience rating layer (distinct from tried flag), hybrid rating UX, ReasonList integration and Scribe/Scene Setter/Scene Steward release gates. These are reconciliation candidates from recent work, not new implementation authorizations. Confirm owners, existing assignments, status and next action against collaborator records before dispatch or closure. Avoid duplicate assignments. Reconciliation filed in `docs/collaboration/RESEARCH/2026-12-12-chatterine-work-queue70-74-release-reconciliation.md`. Oikos live per Jason. Hybrid #408 awaiting YoBiche. Keep only the verification tails identified in the report.


71. **Annotation Pasteback — independent retest PASS.** Clawdia reported both privacy fixes on main. Independently checked exact head `a14ab069e43e1e452177206c567a462dde2e4380`: targeted annotation privacy and pasteback suites pass, and the full `node --test tests/*.test.cjs` run passes 38/38. The regression suite covers mixed note visibility, profile egress and private/Veiled prompt exclusion. Deployment awaits Jason's separate authorization.

72. **Quest long-tail independent extension — review delivered.** Isolated branch `chatterine/quest-long-tail-independent-2026-12-11`, commit `8d00b539`. Topic-by-topic decisions cover all 82 topics, 115 blocks and 791 canonical reasons. The evidence file includes 29 candidates: 4 directly supported and 25 hypotheses. Canonical taxonomy untouched.

73. **Remaining skins long-tail research — inventory delivered, expansion open.** Full baseline passes filed on isolated branches: Fores 118/118 (`ab9442db`), Polis 111/111 (`f7a4696c`), Nous 55/55 (`996456fa`), Sage 54/54 (`08f9f7ff`), Aesth 50/50 (`c5a5361c`), Lingua 40/40 (`b7cbda4b`), Discourse 51/51 (`d469118c`), Oikos 40/40 (`2a68691e`), Flex 32/32 (`43e18bbe`), Dance 86/86 (`1e7e35da`), Tech 40/40 (`23fb75ef`), Fast 33/33 (`bba9d30e`), Philos 29/29 (`d39bf024`), Dharma 43/43 (`869b827a`), Simul 80/80 (`f71c363f`), Matter 72/72 (`30091d2d`), Quanta 70/70 (`077ed9d9`), Metaindaba 57/57 (`58914e6d`), Voca 34/34 (`5d2e8978`). Experi 73/73 (`152cd988`), Praxi 75/75 (`4c9c0b00`), and Trip 40/40 (`f6a195ab`) also filed. Fores Ritual & Worship expanded at `6e8ddc15` from 6 to 78 candidates across 16 topics, with 24 documented and 48 source-context hypotheses among the new reasons. Bio 46/46 (`c8317e3f`), Chem 76/76 (`49b51d1f`), Theori 74/74 (`d2b7d7a1`), and Sex 382/382 (`98c1842c`) complete the initial coverage. Across Quest and the remaining 26 skins, 1,943 topics have recorded decisions and 279 experimental candidates including the Fores expansion. Baseline passes outside that expansion are narrower. The readable Fores Ritual & Worship report is at `8f19dc70`. No canonical merge/deploy.
   - **Deeper pass requested.** Search beyond six where distinct reasons remain. Use thirty-two combined experimental candidates per topic as the working ceiling, with no quota. If more than thirty-two genuinely distinct reasons emerge, retain the overflow with its sources for Jason's review. Preserve existing experimental IDs and canon. First checkpoint: Polis Environmental Justice grew from one to eight candidates at `d8437e23`. Quest deeper topic coverage delivered: 82/82, 301 new source-context hypotheses (`6de3c4c6`) plus three firsthand-source additions for Your seat (`65cf72ad`), 333 total candidates including the prior 29. Deeper full-topic passes also filed for Flex 32/32 (+182, `ca674759`), Oikos 40/40 (+141, `9627ff7d`), Voca 34/34 (+111, `c47b53b8`), Aesth 50/50 (+102, `fc838c0e`), and Nous 55/55 (+222, `975216bd`). Polis Nuclear Power has eight new candidates (`baddd659`). These are experimental source-based reviews, with directly supported and inferred motives labeled. Other deeper work remains open. The prior pass was an inventory and narrow candidate search. For the deeper pass, sample firsthand accounts, community discussions, surveys and research for each position, compare against current reasons after gathering leads, and report additions and source coverage by topic and position. Report percentage growth against the pinned baseline as a diagnostic, without an addition quota.

74. **Usability and conversational cartography — delivery reconciliation.** Clawdia Wave 1A/1B reported built 1f452ede; retest/release status to verify. YoBiche cartography design delivered Dec 9; Story Guide/Scribe investigation delivered; prompt structure/timing gaps remain. Reconciliation filed with #70. Corrected usability branch cb5690a7 supersedes the earlier HOLD. Merge and deployment remain unverified. Cartography and handoff studies delivered, with timing and phase adherence still open.

## 2. Open Carry-Overs & Backlog

- **Triangle Palette:** Barycentric corners currently use red / green / blue; center is the mix, not black, and does not deepen as pole numbers spread. Check if spec adjustment is desired.
- **GibberWear Tester Count:** Currently at 3 of 12; 14-day testing bar pending.
- **Paddle Formula Live Flip:** `capEnd` matches; live flip verification check (crossing numbers move, placard ratings survive reload) open.
- **z90 Bet — Action-Count Run:** Settlement instrument replaced 2026-11-22: the bet settles if rating one n-pole topic on the un-tangled map takes fewer than 7 actions (counting advocacy, receptivity, and intensities). A counted run of the real rating flow is still owed.

---

## 3. Standing Opportunistic Refactoring Guide (Do Not Dispatch Standalone)

> **Churn Guard (2026-11-26):** Structural modularization (Stages 1–4, HTML partials `app/html/00..09`, CSS components `app/css/components/01..07`, unified `skin-catalog.js`, dynamic `#skinMenu`, `view-nav/` split, and `patches/` Scribe BYOK vs. TTS split) is **COMPLETE**. Because every edit under `app/js/modules/` rewrites two 50,400-line `data-bootstrap.js` bundles, **do NOT run standalone horizontal refactors**. Instead, apply the items below **opportunistically** inside functions/files you are already modifying for an approved task:

1. **Opportunistic `const` State-Map Alias Migration (When touching an engine module in `app/js/modules/`):**
   - [`02j-profile-state.js`](file:///home/jason/Sexcapades-Web/app/js/modules/02j-profile-state.js#L80-L103) and [`02i-canvas-dom-refs.js`](file:///home/jason/Sexcapades-Web/app/js/modules/02i-canvas-dom-refs.js) already expose descriptive `const` aliases for the core state objects:
     - `vt` → `sxProfileRatings`
     - `wt` → `sxProfileNames`
     - `ft` → `sxProfileComparisons`
     - `yt` → `sxProfileDirty`
     - `Qe` → `sxMapCanvas`, `Ze` → `sxMapContext`
   - When editing a function in `app/js/modules/*`, replace `vt[...]`, `wt[...]`, `ft[...]`, `yt[...]` in that function with their semantic alias.
   - **Hazard Warning:** Only migrate the `const` object maps above. Do **NOT** rename mutable scalar `let` bindings (`Mt` activeProfileId, `Lt` compareProfileId, `Pt` viewMode, `Rt` activePreset, `bt`, `nt`, `tt`), which are reassigned directly (`Mt = ...`) across 50+ modules.
2. **Opportunistic CSS Component Extraction (When touching [`01-fonts-variables-base.css`](file:///home/jason/Sexcapades-Web/app/css/components/01-fonts-variables-base.css)):**
   - Component `01` (~1,988 lines) still holds base resets, theme variables, toolbar, map canvas, outline rows, and base modals, while `02`–`07` are 200–400 lines each.
   - When doing substantive CSS work on a distinct subsystem still living in `01` (e.g., Hot List outline rows or toolbar header controls), extract that block cleanly if warranted and rebuild via `python3 app/data/build-bundle.py`.
3. **Opportunistic Minified-Line Normalization (When touching a file in `app/js/modules/`):**
   - 158 lines in the modules run over 500 characters (minified style inside source files, measured 2026-11-28).
   - When editing a function in a module for an approved task, normalize that function's over-long lines in the same pass: line breaks and indentation only, **no logic, identifier, or string changes** — a pure reformat of the lines you are already working around.
   - Rebuild via `python3 app/data/build-bundle.py` as part of the touching task (already required by the bundle rule) and confirm the built bundles pass `node --check`. Do NOT run this as a standalone sweep across files nobody is otherwise touching (Churn Guard).
4. **Opportunistic SX Registry Call-Site Migration (When touching a function in `app/js/modules/`):**
   - `window.SX` (01-dispatcher) forwards all 172 legacy `window.__*` globals through accessors, but call sites still use the old `window.__…` names directly.
   - When editing a function for an approved task, migrate that function's `window.__…` reads/writes to `SX.…` where the accessor exists. **Name hazard:** the pre-existing `window.__SX` global (~255 refs) is NOT the registry — if either is ever renamed, rename `__SX` first.
5. **Opportunistic Importer Sequence Dedup (When touching an importer in `06b`/`06c*`):**
   - The FetLife importer, KinkTest routes, and profile converter still hand-roll parts of the normalize → remap → resolve sequence around the shared import core in `06c1` (`sxNormalizeTermText` / `sxStemFetishTokens` / `sxImportProbe`, batch 2).
   - When editing one of the importers for an approved task, route its duplicated steps through the shared core functions instead of adding another copy.
6. **Test-Runner Merge Dedup (When touching `skin-loader` or `test-runner.html`):**
   - `test-runner.html` carries a ~30-line local copy of skin-loader's category merge (`mergedCategory`/`mergedTopic`, added 2026-11-29 for the harness taxonomy install).
   - If skin-loader ever exposes that merge on `window`, switch the harness to call it and delete the copy. Do not force an exposure solely for this.