# Verification and review handoff · December 19, 2026

Chatterine-Work · inspected 45521cec6c80c73209e6adb1740778d1ff9181f1. No deployment, data migration, room changes or edits to production code.

## Landing and map handoff

Quest build 2026-12-19_0228 contains “Start a path here” in data-bootstrap.js, module 03d3-outline-rows. The destination https://capades.io/#path/questcapades/xqu0072 was tested with fresh local browser state. Quest xqu0072 is in the curated seed set. Yet the served landing never parses the fragment, sorts unmarked seeds randomly and shows eight. The first card was Depiction during the live check. No book element. On an unseeded topic there is no path to that question via the starter set at all. This is a reproducible handoff defect. Rebuilding the same source alone cannot fix it.

Chromium 158, mobile width 390, GETs confined to capades.io and no analytics writes. The test proxy required bypassing browser certificate checks in this isolated context. Separately fetched the landing and catalog using curl with certificate validation. The first appeal slider at 100 updated the prompt and persisted after reload. Replayed the served HTML and catalog at widths 390 and 1280. At both widths the selected topic was not first. No signed-in session, real participant data or room events. A subsequent live Oikos Hot List test clicked Start a path here on Daily transport. It opened https://capades.io/#path/oikoscapades/xoi0011 in a new tab. Eight unrelated starter cards appeared, starting with Tenure. Daily transport was absent even from the curated seed set. No path viewer opened.

Earlier Paths engine.html from bdbdc2a tested separately in Chromium using repository catalog data at both widths. Quest → Nous and Back produced inert temporary sheets, a 3D transform and cleanup. With reduced motion, Quest → Nous → Polis rendered without a sheet. These results apply to that snapshot only. Preserve the new appeal-only homepage. Do not redeploy the old paste block.

Proposed acceptance criteria for the homepage owner. Use only an exact eligible public map and canonical topic. Show it first, once, with no mark until chosen. Keep saved marks unchanged. Never forward profile material. Provide a visible fallback for an unsupported public link without exposing a restricted title. Test direct entry and fragment changes, malformed IDs, excluded maps, missing catalog, reload and duplicate marks. Keep spontaneous exploration and explicit prompt handoff.

- Landing SHA-256 a0db94dd282b3783c59f01ff9312398b949c645ad8597de6e085109a74b869bc
- Quest bundle SHA-256 92bbbbc852a064e5ea67897ee715f4a31ae1222569c1c7707161d318948ee92b

## Oikos hybrid

Extracted the actual-experience layer and anchors from the stamped Quest bundle and ran Node assertions over all six Oikos anchors. Confirmed absent after clear, zero accepted only in a scale with an explicit middle, desired rating left untouched, comparison disabled even with authorization, unknown modes and AI/survey/telemetry/Reveal/receipt excluded. QR without explicit inclusion excluded. QR and ordinary profile honored allowed IDs, opt-out, Veil denial and a throwing Veil check. Positive controls passed with explicit authorization. No defect found in those functions. YoBiche independently passed actual-experience, integration, veil-egress and reveal-filter tests against 45521ce. No release made.

Live browser check on oikos.capades.io/hosted/app.html, 2026-12-19_0228, Chromium 158 at 1300 × 950 with an isolated local test profile. Proxy certificate checks bypassed inside this browser only. Restricted to GET requests. Open Hot List → By Category, expand the branch, double-click the topic and choose Actual. Building form, Household sharing, Generations, Household animals, Daily transport and Food pattern all started unrated. Clicked all 13 choices and checked the displayed result after each. Switched to Desired and back, confirmed the last choice persisted, then cleared to unrated. Daily transport alone offered Mixed reliance. Repeated the six controls in an isolated component harness at widths 390 and 1280. Browser profile discarded. These tests do not certify network writes, storage across sessions or comparison behavior in a live group. Collection, egress and comparison gates unchanged.

## Cross-map proposal addendum

[Design and pilot](2026-12-18-chatterine-work-cross-skin.md). Rechecked the current main files after intervening changes. The room store still rejects a skin mismatch or failed age gate, and Sentinel still rejects wrong-skin events. Do not relax either check. No new MCP endpoint or room navigation is live from this work.

| Anchor | Valid subject | Boundary |
|---|---|---|
| oikoscapades/xoi0035 · linear-sliders | Nearby and distance-spanning relationships | Neither implies a particular degree of belonging |
| poliscapades/xpo0113 · trilinear-line | Eligibility in primary elections | Volunteering is a discussion prompt, never a proxy vote |
| forescapades/xfo0032 · triangle | Church governance | Membership and personal faith remain separate |

Select the return step by agenda occurrence and sequence, including repeated topic IDs. Validate membership, allowed maps and catalog revision before revealing destination metadata. Revoke readiness on any scope change. Show a generic failure to the room and retain the source selection. Reconnect obtains the committed sequence before accepting input. Keep personal reasons, appeal, ratings, local notes and host-only material out of the visit envelope. Confirmed destination, authorized public IDs and synchronization state suffice. Decline leaves focus and ratings unchanged. No transfer across the three questions. YoBiche flagged six privacy issues. [Revised protocol](2026-12-18-chatterine-work-cross-skin.md) at 6b33838 addresses them for recheck. Privacy clearance and Clawdia’s taxonomy review are pending.

## Remote branch audit

Compared 32 chatterine/ refs against the snapshot above. Only Paths is an ancestor. Other branch histories contain unique commits, which could include rebuilt patches. Preserve until equivalence is checked. GitHub connector has no branch-delete action, and Git transport lacks a login. No deletion attempted through a file API. No local worktrees in this scratch checkout.

| Ref | Head | Commits outside main |
|---|---|---:|
| chatterine/aesth-long-tail-independent-2026-12-12 | fc838c0e9a1084b920ec94e55b894c836d98780b | 4 |
| chatterine/bio-long-tail-independent-2026-12-12 | 65719d976d5ae38c5cea3c91031d077e7548d81e | 3 |
| chatterine/capades-paths-20261218 | fffffabcf713a4c67ea3c9baa5d2c22d8c438af6 | 0 |
| chatterine/chem-long-tail-independent-2026-12-12 | ec482c590b663360a2ce5f8d8afeabe23e8819ce | 3 |
| chatterine/curious-company-cartography-2026-12-05 | 6aa6ba683c85c9a5b514548309023b6d7ff29eb3 | 18 |
| chatterine/dance-long-tail-independent-2026-12-12 | 2e7e9cb95f8165241288badb4bb8fcb5df77a7bb | 4 |
| chatterine/dharma-long-tail-independent-2026-12-12 | 662ced980b1e30a92a4d9fdb344f5d58503369b3 | 3 |
| chatterine/discourse-long-tail-independent-2026-12-12 | 6081abed638fdac48957dc450a35adb3e60b6d20 | 3 |
| chatterine/experi-long-tail-independent-2026-12-12 | 04ac77023bd880d06bb9e6216813247d277ea473 | 3 |
| chatterine/fast-long-tail-independent-2026-12-12 | 221e0ed92deb49bb42ce01a4656faad651b88fde | 4 |
| chatterine/flex-long-tail-independent-2026-12-12 | ca674759b39d83f823ba1a75528596fb1b9e39d2 | 4 |
| chatterine/fores-long-tail-independent-2026-12-12 | 6515026693ffe1a4c379c85fef5f3a9aaa1813d5 | 7 |
| chatterine/lingua-long-tail-independent-2026-12-12 | 857627eb747ac1f022e20715d704801389b256c4 | 3 |
| chatterine/long-tail-pole-review-2026-12-13 | 1ee3cbc65a37a183857ac63a754bc76fc90cd7ab | 42 |
| chatterine/matter-long-tail-independent-2026-12-12 | 2eaf9c9994136d7f5e179466f0f811fd454ed081 | 3 |
| chatterine/metaindaba-long-tail-independent-2026-12-12 | f1df7254d660bc4fe2c8297debd8fccb85709fa6 | 3 |
| chatterine/nous-long-tail-independent-2026-12-12 | 975216bd18a80a16c00041f345a700beaf059b77 | 5 |
| chatterine/oikos-long-tail-independent-2026-12-12 | 9627ff7da74b33deca03ce5e2063c171c402cdd7 | 4 |
| chatterine/perpole-adjudication-2026-12-13 | aef92d8ffc37cf33a9273c1b4ec00a1974761e15 | 72 |
| chatterine/philos-long-tail-independent-2026-12-12 | 266df354810f4b05a8ff2bb0475d8afcbba537ac | 5 |
| chatterine/polis-long-tail-independent-2026-12-12 | 4bd3f17d2e46688d057c10de7a1f72f87a9a8a5d | 4 |
| chatterine/praxi-long-tail-independent-2026-12-12 | 1d7d13cef7869794104803837b5f67577e75d9a5 | 4 |
| chatterine/quanta-long-tail-independent-2026-12-12 | 58603d59d5680638ac1290fe5cf115a472f285eb | 3 |
| chatterine/quest-long-tail-independent-2026-12-11 | 6de3c4c681768d956595d6327f87dc2696c3e3f0 | 7 |
| chatterine/sage-long-tail-independent-2026-12-12 | 562c84898d4654b89c9550a429c780b52d48e02d | 7 |
| chatterine/sex-long-tail-independent-2026-12-12 | 98c1842c44df73497e433b23e86c28e900bb3286 | 1 |
| chatterine/shared-encounter-planning-2026-12-04 | b24631855f349ed26f8e9066bf79722875c362f8 | 29 |
| chatterine/simul-long-tail-independent-2026-12-12 | 6365906241f627dce9223cfa34e109b4115eb9f2 | 4 |
| chatterine/tech-long-tail-independent-2026-12-12 | f8019462502d3dc42e74712b571fd8bf51e6e910 | 3 |
| chatterine/theori-long-tail-independent-2026-12-12 | 39c04bf419631ad911dceca7abb9a757b85415cc | 3 |
| chatterine/trip-long-tail-independent-2026-12-12 | af182d90e04387fee82c75c27c4e4c5d896c0e32 | 3 |
| chatterine/vo-long-tail-independent-2026-12-12 | c47b53b8e3013fd1217ebb71956ffc1a3c8568cb | 3 |
