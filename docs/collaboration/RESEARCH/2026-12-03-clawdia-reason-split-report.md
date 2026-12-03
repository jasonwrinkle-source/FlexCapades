# Polis + Sex research reasons — AI segmentation report

- **Date:** 2026-12-03
- **Dispatch:** `YOBICHE-2026-12-03-REASON-SPLIT` (owner order; reason-weighting decision #2 settled as AI split, whole job to Clawdia)
- **Rulings:** `YOBICHE-2026-12-03-REASON-WEIGHTING-RULINGS` (ID format `R:<topicId>:<poleKey>#<n>`)
- **Mapping file:** `2026-12-03-clawdia-reason-split.json` (same directory)
- **Source:** capades-skins main `0569ecfd` — `poliscapades.json`, `sexcapades.json`
- **Status:** segmentation only. The skin JSONs were NOT edited. Applying the mapping is a separate step after the flagged cases are reviewed.

## Counts (verified before segmenting)

| Skin | Poles with a `reasons` string | Reasons out |
| --- | --- | --- |
| Polis (`poliscapades.json`, 111 topics) | 333 | 708 |
| Sex (`sexcapades.json`, 382 topics) | 730 | 1,460 |
| **Total** | **1,063** | **2,168** |

Reasons per pole: 1 reason — 33 poles; 2 reasons — 962; 3 reasons — 61; 4 reasons — 7.
Flagged for human review: **44 poles** (40 Polis, 4 Sex).

Extraction used a full-tree walk (topics + `parentTopics` + `subcategories[].topics`). The dispatch's warning held: a top-level-only walk finds just 76 poles; the full walk reproduces the dispatched counts exactly (333 / 730 / 1,063).

## Method

A reason is a single distinct argument/claim that could stand alone. Segmentation was by meaning, not punctuation:

- Split at `; ` where the two sides are distinct arguments (the usual case — 962 poles land on exactly 2 reasons).
- Split within a clause at `, and ` / ` and ` / `, ` only where the parts are distinct standalone arguments (e.g. separate benefits, harms, premises).
- Kept together: qualifications, `because`/`which` clauses, conditional clauses, em-dash parentheticals, and explanations of the same claim (e.g. the colon clause in the Sex template's second half).
- Wording preserved exactly: every reason text is an exact substring of its original string, segments in order, and segments plus separators from `{'; ', ', and ', ' and ', ', '}` consume the whole original. Verified mechanically for all 1,063 poles — 0 failures, 0 dropped words, 0 rewordings.
- IDs are `R:<topicId>:<poleKey>#<n>`, n from 1 per pole; all 2,168 IDs well-formed and unique. Every reason carries `source: "research"`.

## What the data actually looks like

- **Sex is almost entirely templated.** Four rigid templates, each splitting cleanly into 2 reasons at the single `; `: give (control claim + partner's-reaction reward), receive (stop-directing/simply-feel + being-the-focus), self (concentration claim + no-substitute claim), and the pole-name topics ("this pole names what draws them" + precise-matching benefit). No within-clause splits were warranted anywhere in Sex: the comma/`and` lists inside the first clauses are facets of a single claim. 726 of 730 Sex strings have exactly one `; `; the 4 exceptions are the flagged t0414–t0416 cases below.
- **Polis is the real segmentation work.** 75 of 333 strings have no semicolon at all, and those comma/`and`-joined strings hold one to four distinct arguments each (e.g. xpo0036 urgent-action splits into 4). The semicolon split alone would have given 591 Polis reasons; meaning-based splitting gives 708.

## Judgment calls recorded (not flagged, but a reviewer should know)

- **Give-template control verbs (Sex, all give rows):** "they set the pace, read their partner's responses moment to moment, and take responsibility for doing it well" was kept as one reason — facets of the single "in their hands" agency claim. Splitting it would leave bare verb-phrase fragments that cannot stand alone. If a finer grain is wanted, it is a uniform re-split of all give rows, not a per-row judgment.
- **Verb-phrase lists (Polis):** where a pole lists distinct effects ("protects…, forces…, and provides…"), each verb phrase was split into its own reason (e.g. xpo0053 keep-the-electoral-college, xpo0057 term-limits). These are flagged individually below as judgment calls.
- **Noun-phrase lists kept together:** e.g. xpo0053 reform-the-college's three reform mechanisms are examples under one claim, not standalone arguments.
- **Em-dash parenthetical splits (Polis, 5 poles):** where the split falls right after an em-dash parenthetical, the first segment ends with an orphaned `—` (wording preserved exactly, but it reads as ending mid-thought). Flagged below; a reviewer may prefer re-attaching the parenthetical or accepting the orphan.

## Open questions for human review

1. **Bare statistics as reasons (xpo0014, xpo0029):** two Polis poles carry a bare cited statistic as their second "reason" (union density 9.9% vs 20.1%; 8.0% uninsured in 2023). Should a statistic be a reason, or evidence attached to the argument it supports?
2. **Ambiguous referent (xpo0006 MMT):** "job guarantees can stabilise both" — unclear what "both" refers to.
3. **Meta/placeholder pole (xpo0110 `shifted`):** records a holder whose position has moved, not a substantive reason. Its holders' reasons are those of whichever settled position they currently hold.
4. **Orphaned em-dash segments (5 poles):** see flags — accept, or re-attach the parenthetical to the following segment?

## Flagged cases (44)

| Topic | Pole | Flag |
| --- | --- | --- |
| xpo0006 | modern-monetary-theory-mmt | Ambiguous referent: "job guarantees can stabilise both" - unclear what "both" refers to (inflation and resources from the prior clause? employment and something else?). |
| xpo0010 | anti-imperialist-solidarity | Split at ", and" is a judgment call: the two clauses could also be read as one premise-to-prescription argument. |
| xpo0014 | strong-labor-protections | Second segment is a bare statistic (union membership figures), not an argument. |
| xpo0029 | guaranteed-coverage | Second segment is a bare statistic (uninsured share), not an argument. |
| xpo0036 | urgent-action | Split at bare commas (", " / ", and "); granularity is a judgment call - three distinct claims kept separate. |
| xpo0038 | keep-the-fleet-build-selectively | Second reason "neither worship nor phobia." is a fragment/slogan rather than a full claim. |
| xpo0038 | phase-it-out | Split at bare commas (", " / ", and "); granularity is a judgment call - three distinct claims kept separate. |
| xpo0043 | a-safety-net-market-led | Second reason "a net, not a direction." is a fragment/slogan rather than a full claim. |
| xpo0043 | support-farmers-reform | Split at bare commas (", " / ", and "); granularity is a judgment call - three distinct claims kept separate. |
| xpo0051 | easy-voting-with-id | Contains two arguments (compatibility of access and ID; ID reassures losers) joined by an em-dash "— and", which is not a permitted split separator, so kept as one reason. |
| xpo0052 | disclosure-without-caps | Two distinct arguments (sunlight lets voters judge; caps entrench incumbents and drive money darker) joined by an em-dash 'while' clause - no separator in the allowed set, so kept as one reason. |
| xpo0053 | abolish-the-college | Borderline split at ', and': the principle (president chosen by the people counted equally) vs the legitimacy consequence (a system that can install the popular-vote loser) could be read as one argument. |
| xpo0053 | keep-the-electoral-college | Verb-phrase list split into separate reasons (each verb phrase a distinct effect/benefit) - judgment call; could be read as one compound claim. |
| xpo0053 | reform-the-college | List of three reform mechanisms (proportional/district allocation, faithless-elector laws, interstate compacts) kept as one reason - examples under a single claim, not standalone arguments. |
| xpo0054 | modest-reforms | Borderline split at ' and ': 'the system's basics are sound' vs 'legitimacy rests on familiarity' could be read as one compound premise. |
| xpo0057 | term-limits | Verb-phrase list split into separate reasons (each verb phrase a distinct effect/benefit) - judgment call; could be read as one compound claim. |
| xpo0061 | smarter-regulation | Two premises (the goals of protection are right; the machinery is often dumb) plus a prescription kept as one reason - the prescription follows the second premise after an em-dash, so there is no clean split point. |
| xpo0065 | pro-life | Borderline split at ', and': the rights claim (unborn child has a right not to be killed) vs the moral-judgment claim (a society is judged by protecting its most defenceless) could be read as one argument. |
| xpo0068 | equal-treatment-limited-mandates | Two linked positions (equal treatment owed; contested mandates decided case by case) joined by a 'while' clause - no separator in the allowed set, so kept as one reason. |
| xpo0071 | reform-and-accountability | Split falls immediately after an em-dash parenthetical, so the first segment ends with an orphaned em-dash - wording preserved exactly, but the segment reads as ending mid-thought. |
| xpo0072 | tougher-enforcement-sentencing | Split falls immediately after an em-dash parenthetical, so the first segment ends with an orphaned em-dash - wording preserved exactly, but the segment reads as ending mid-thought. |
| xpo0073 | keep-it | Borderline: 'retribution is a legitimate purpose' and 'some crimes deserve death' kept as one reason (principle + application). |
| xpo0081 | fundamentals-honestly-taught | Borderline split at ', and': the core-subjects claim vs 'both propaganda and omission betray it' could be read as one argument. |
| xpo0082 | close-the-department | Split falls immediately after an em-dash parenthetical, so the first segment ends with an orphaned em-dash - wording preserved exactly, but the segment reads as ending mid-thought. |
| xpo0084 | fund-them | Split falls immediately after an em-dash parenthetical, so the first segment ends with an orphaned em-dash - wording preserved exactly, but the segment reads as ending mid-thought. |
| xpo0085 | bigger-stronger-military | Borderline split at ', and': the general deterrence principle vs the current peer-challenger context could be read as one argument. |
| xpo0086 | keep-the-draft | Verb-phrase list split into separate reasons (each verb phrase a distinct effect/benefit) - judgment call; could be read as one compound claim. |
| xpo0088 | avoid-entangling-alliances | Split falls immediately after an em-dash parenthetical, so the first segment ends with an orphaned em-dash - wording preserved exactly, but the segment reads as ending mid-thought. |
| xpo0088 | strengthen-alliances | Verb-phrase list split into separate reasons (each verb phrase a distinct effect/benefit) - judgment call; could be read as one compound claim. |
| xpo0089 | compete-without-decoupling | Borderline split at ' and ': 'broad trade benefits US consumers and firms' vs 'gives both sides a stake in peace' could be read as one compound benefit claim. |
| xpo0092 | disarm | First clause split into three distinct claims (existential threat; use would be mass murder; every year of possession is accident/miscalculation risk) - judgment call; could be read as one compound claim. |
| xpo0098 | abolish-it-entirely | Borderline split at ' and ': 'taxing income punishes production' vs 'requires an intrusive apparatus that audits private life' could be read as one compound harm claim. |
| xpo0100 | no-guaranteed-income | Borderline split at ' and ' in the second clause: 'severs income from contribution' vs 'must be financed by taxing producers' could be read as one compound objection. |
| xpo0102 | gold-or-commodity-standard | Borderline split at ' and ': 'disciplines spending' vs 'protects savers' could be read as one compound benefit claim. |
| xpo0104 | end-military-aid | Borderline split at ', and': 'arms transfers fuel arms races and wars by proxy' vs "'aid' that is really weapons exports makes the US armourer to conflicts worldwide" could be read as one compound harm claim. |
| xpo0104 | provide-military-aid-freely | Verb-phrase list split into separate reasons (each verb phrase a distinct effect/benefit) - judgment call; could be read as one compound claim. |
| xpo0107 | necessary | Verb-phrase list split into separate reasons (each verb phrase a distinct effect/benefit) - judgment call; could be read as one compound claim. |
| xpo0110 | shifted | Meta/placeholder pole: this records a holder whose position has moved rather than a substantive reason; its holders' reasons are those of whichever settled position they currently hold. |
| xpo0111 | proportional-representation | Borderline split at ' and ' in the second clause: 'PR gives minorities representation' vs 'forces coalition government by negotiation' could be read as one compound benefit claim. |
| xpo0111 | winner-take-all | Borderline split at ' and ' in the second clause: 'it magnifies the winner's mandate' vs "keeps the College's arithmetic simple and predictable" could be read as one compound benefit claim. |
| t0414 | edged | quoted semicolon kept inside reason 1: the skin's own words contain an internal '; ' (e.g. 'Mastery over the precipice; sustained plateau state.'); split taken at the later '; ' before 'naming this pole separately' — the quoted phrase is one description, not two reasons |
| t0414 | ruined | quoted semicolon kept inside reason 1: the skin's own words contain an internal '; ' (e.g. 'Mastery over the precipice; sustained plateau state.'); split taken at the later '; ' before 'naming this pole separately' — the quoted phrase is one description, not two reasons |
| t0415 | anarchy | quoted semicolon kept inside reason 1: the skin's own words contain an internal '; ' (e.g. 'Mastery over the precipice; sustained plateau state.'); split taken at the later '; ' before 'naming this pole separately' — the quoted phrase is one description, not two reasons |
| t0416 | union | quoted semicolon kept inside reason 1: the skin's own words contain an internal '; ' (e.g. 'Mastery over the precipice; sustained plateau state.'); split taken at the later '; ' before 'naming this pole separately' — the quoted phrase is one description, not two reasons |

## Verification summary

- Extraction counts reproduced the dispatched counts exactly (333 / 730 / 1,063).
- Every pole: reason texts are exact substrings in order; segments + allowed separators consume the whole original (0 failures).
- Every ID matches `R:<topicId>:<poleKey>#<n>` with n sequential from 1; all unique.
- Every reason has `source: "research"`.
- No skin JSON was modified; no other field was touched. The mapping file is the only new data.

## Next step

Review the 44 flags (and the 4 open questions above). Once they are settled, the mapping can be applied to the skin JSONs as `reasonList` per pole — a separate implementation step.
