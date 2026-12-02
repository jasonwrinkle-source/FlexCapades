# Gemini v3 §2.2 — Independent Verification of the Ten Statistics-Pipeline Defects

## Post-fix re-audit (2026-12-02, commit 2c4ffce9 — Rev 4.2 touch-up)

Gemini's lane landed the pipeline fix (commit `2c4ffce9`, on main, 2026-12-02 13:52 CST) after this
verification was run. The verdicts below stand against the code **as verified pre-fix**; this section
re-audits each defect against the post-fix code (`git show FETCH_HEAD:<path>`, verified 2026-12-02
by the author). The fix is **unlinted** (no PHP CLI on this VM; YoBiche's review records the same)
and has had **no live smoke test** — it rides the next deploy-all, and GEMINI-2026-12-02-09 stays
**Open** until then.

| # | Defect | Post-fix state (2c4ffce9) |
|---|---|---|
| 1 | Wire-format break + byte overflow | **ADDRESSED in code.** `06d3` now posts JSON (`ratings: JSON.stringify(payload.ratings)`, `marks: JSON.stringify(payload.marks)`, `06d3:102–103`); `sxSurveyShareToken` is gone from `06d3` and `05a` (0 occurrences); `collect.php` parses JSON ratings. The binary-token path is removed. |
| 2 | Duplicate-row / clobber bug | **BEHAVIORALLY addressed; schema ask STANDS.** `collect.php` upserts by (uuid, profile_uuid) with lookup indexes, but the comment at `collect.php:230` states the indexes are deliberately non-unique ("so pre-existing DBs with legacy duplicate rows never error on open") — no `UNIQUE(skin_id, profile_uuid)` in the `CREATE TABLE`. **Failure mode is loss, not duplication** (YoBiche's v3 verification, replicated in SQLite: the fallback DELETE removes the browser-keyed row). P3 stands as the schema-level ask. |
| 3 | Missing skin isolation | **ADDRESSED.** `surveys` CREATE TABLE carries `skin TEXT` (`collect.php:153`) with a migration (`:214–215`); `collect.php:33–34` documents the canonical 25-skin prefix ↔ ID map; events carry skin since 2026-11-18. |
| 4 | No dev-host / QA-fleet exclusion | **PARTIAL.** `06d3:80` blocks non-production hosts by default unless `window.__SX_ALLOW_LOCAL_SURVEY_POST`; `utm_source` is sent (`06d3:108`) and stored, so fleet rows are identifiable. But the `fleet%` filter (`collect.php:466–471`) is still display-count only ("only the displayed count excludes them") — fleet rows remain in the table and in every other aggregation. |
| 5 | Flank double-counting & halved k-anonymity | **ADDRESSED in its counting part.** `histogram.php:291–296` dedupes by profile_uuid (dedupKey `p:`profile_uuid or `u:`uuid, newest row per profile wins; header line 9 documents it) and aggregates over the deduplicated skin respondent set. `$MIN_RATINGS` is still 20 (`histogram.php:19`) — the P7 raise to 30 was not taken. |
| 6 | Missing `marks` column & MNAR bias | **ADDRESSED (code part).** `marks TEXT` in the `surveys` CREATE TABLE (`collect.php:155`) with a migration (`:217–218`); `collect.php:293–297` whitelists 5 anonymous marker tokens. **Simulation re-run:** YoBiche's v3 verification re-ran the MNAR simulation exactly (E1 0.2244, E2 0.1571); the behavioral premise (MNAR vs MAR) remains an assumption, not a measurement. The thorough-cohort prevalence definition (P4) is still owed as design, not code. |
| 7 | No `created_at` / cohort tracking | **ADDRESSED.** `created_at` in the `surveys` CREATE TABLE with a migration (`collect.php:226–228`); `updated_at` present. First-seen/epoch bookkeeping (P9) is still owed. |
| 8 | Privacy & quasi-identifier uniqueness | **UNADDRESSED.** The fix commit carries no snapshot/rounding/purge machinery; live exact counts and indefinite raw-vector retention are unchanged. |
| 9 | Zero anti-gaming / Sybil defense | **UNADDRESSED.** No rate limiting, throttling, or 429 in `collect.php`. |
| 10 | Closed-loop endogeneity | **UNADDRESSED.** The 02g popularity sort is still real, at `02g:442–444` (not :435, as the original verdict already corrected); no epoch freezing or movement caps landed. |
| 11 | `$TOPIC_TOTAL = 404` hardcoded | **ADDRESSED in the completion path; partial elsewhere.** `completion.php:32` defaults to 370 with per-skin detection (`:229`, `$TOPIC_TOTAL = $detectedTotal > 0 ? $detectedTotal : $DEFAULT_TOPIC_TOTAL`). `rung_times.php` still carries the hardcoded 370 (`:16`) — the stale 404 is gone, but the per-skin derivation there is not done. |

**Post-fix totals: 6 addressed (1, 3, 5-counting, 6-code, 7, 11-completion), 1 partial (4), 1 behaviorally-addressed-with-schema-ask-standing (2), 3 unaddressed (8, 9, 10).** Remediation plan status: P1, P2, P4-code, P7-counting, P11-completion done in code; P3 (UNIQUE constraint), P5 (fleet exclusion from snapshots, not just display), P6, P8, P9, P10 open; P7's floor raise (20 → 30) not taken; P11's rung_times derivation not taken.

**Scope / method.** Research only; no code was changed. Every claim in Gemini v3 §2.2
(`docs/collaboration/RESEARCH/2026-12-02-gemini-scoring-mathematical-models-v3.md`, read from
`FETCH_HEAD` in `flexcapades-hotlist`) was checked against the code at `FETCH_HEAD`. Server files
were read from the faithful extracted copies in `~/workspace/rev42/api/` (verified byte-identical
to `FETCH_HEAD:site-tree/public_html/hosted/api/*.php` by `diff`); client files were read via
`git show FETCH_HEAD:<path>`. All line numbers below are the FETCH_HEAD line numbers.
Paths are abbreviated: `collect.php`, `histogram.php`, `completion.php`, `rung_times.php` are the
hosted API files; `06d3`, `05`, `02a`, `03e1`, `02g` are the app JS modules named in the task.

**Headline result: 7 of 10 CONFIRMED, 3 PARTIALLY CONFIRMED, 0 refuted, 0 wholly unverifiable.
The 11th (housekeeping) item is CONFIRMED.** Gemini's line citations are frequently a few lines
off and twice name the wrong column/function, but in no case does a citation error overturn the
substance of a defect. Details and caveats per defect below.

---

## Defect 1 — Wire-format break + byte overflow — **CONFIRMED**

Code facts, all verified:

- The only survey sender in the bundle posts a binary token, not JSON. `06d3:34–41`:
  `await sxPostCollect({ action: "survey", uuid: sxAnonUuid(), ratings: sxSurveyShareToken(n), app_version: "3.5", app_build: …, topic_count: i.rated })`.
- The token is Base64URL-encoded binary beginning `"SX\x01"`. `05:698–708` (`sxSurveyShareToken`):
  `const o = new Uint8Array(9 + a.length + r.length), s = new DataView(o.buffer); return o.set([ 83, 88, 1 ], 0), s.setUint32(3, yu), o[7] = a.length, o[8] = r.length / 3, o.set(a, 9), o.set(r, 9 + a.length), sxBase64UrlText(o);`
  (83, 88 = ASCII `S`, `X`; `sxBase64UrlText` at `05:677–681` is a `btoa` + URL-safe replace.)
- `histogram.php` expects JSON in the stored column and silently skips anything else.
  `histogram.php:44–47`: `$result = $db->query("SELECT ratings FROM surveys WHERE ratings IS NOT NULL AND ratings != ''"); … $ratings = json_decode($row['ratings'], true); if (!is_array($ratings) || !isset($ratings[$topic])) continue;`
  `json_decode` of a Base64URL token returns `null`, so every main-app submission is skipped.
  `collect.php:255–270` stores the token string verbatim in `surveys.ratings`; nothing server-side
  ever decodes the binary format.
- Byte overflow is real, in both places Gemini names:
  - Topic index: `05:702–704`: `fu.forEach((t, n) => { … (o || s || l) && r.push(n, o << 4 | s, l); });`
    `n` is the positional index into `fu` (the label-filtered catalog list, `05:683`), pushed into a
    plain array that is then written into a `Uint8Array` at `05:708` (`o.set(r, 9 + a.length)`);
    `Uint8Array` conversion wraps values mod 256.
  - Rated-topic count: `05:707`: `o[8] = r.length / 3` — a single byte; a profile with >255 rated
    topics wraps.
  - Sexcapades catalog size verified from `FETCH_HEAD:app/data/skins/sexcapades.json`:
    **370 topics**, so indices 256–369 — **114 topics** — are exactly the ones that wrap. Gemini's
    "114 of 370" arithmetic is correct.

Citation corrections (substance unaffected): Gemini writes `histogram.php:45–63` runs
`json_decode($row['survey_data'], true)` — the actual column is **`ratings`**, not `survey_data`
(`histogram.php:44–46`). His parenthetical "(only quickstart JSON is parsed)" could **not** be
verified: no JSON-format survey sender was found anywhere in the audited modules — the 06d3 token
sender is the only `action: "survey"` sender in the bundle — so the accurate statement is stronger:
effectively **100% of main-app submissions** are unparseable by `histogram.php`, full stop.

## Defect 2 — Duplicate-row / clobber bug — **CONFIRMED** (mechanism caveat)

- Fresh-DB guard failure verified. `collect.php:145–153` creates the table *with* the column:
  `CREATE TABLE IF NOT EXISTS surveys ( uuid TEXT PRIMARY KEY, profile_uuid TEXT, ratings TEXT, … updated_at … )`.
  The migration at `collect.php:197–201` —
  `if (!in_array('profile_uuid', $surveyCols, true)) { $db->exec('ALTER TABLE surveys ADD COLUMN profile_uuid TEXT'); $db->exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_surveys_profile_uuid ON surveys(profile_uuid) WHERE …'); }`
  — therefore never executes on a fresh DB, and `idx_surveys_profile_uuid` is never created there.
  (Gemini cited 142–150 / 191–195; actual 145–153 / 197–201.)
- The client never sends `profile_uuid`: the sole survey payload is `06d3:34–41` (fields: `action`,
  `uuid`, `ratings`, `app_version`, `app_build`, `topic_count`), and a grep for `profile_uuid`
  across all five audited client modules returns **zero hits in JS** (server file only).
- Clobber half verified: without `profile_uuid`, the only upsert is browser-UUID-keyed —
  `collect.php:255–263`: `INSERT INTO surveys (…) VALUES (…) ON CONFLICT(uuid) DO UPDATE SET …` —
  and the browser UUID is one-per-browser by construction (`02a:354–357`: `function sxAnonUuid() { return s || (s = makeProfileUuid()), s; }`).
  So multiple profiles in one browser overwrite one row, and one person on two devices/browsers
  creates two rows. Both halves of Gemini's claim hold.
- Mechanism caveat on the duplicate half: Gemini says a `profile_uuid` submission "inserts 2
  duplicate rows (`ON CONFLICT(profile_uuid)` fails silently or doubles)". The code *by design*
  writes a second, profile-keyed row whenever `profile_uuid` is present (`collect.php:272–285`,
  comment at 272–274: "also upsert a profile_uuid-keyed row"), so double-counting in any
  whole-table aggregation (which is what `histogram.php:44` does) is by construction, not just by
  index failure. On a fresh DB the second upsert's `ON CONFLICT(profile_uuid)` (line 278) has no
  matching unique index to arbitrate it, and the `try/catch` fallback (`collect.php:295–309`)
  delete-then-inserts re-using the browser `uuid`, which itself collides with the first row's
  primary key — the failure mode is messier than "fails silently". This branch is currently dead
  in practice because no client sends `profile_uuid`, but the schema/guard defect and the
  by-design double-row are both real.

## Defect 3 — Missing skin isolation — **CONFIRMED**

- `surveys` has no `skin_id`: the full column list at `collect.php:145–153` is `uuid, profile_uuid,
  ratings, app_version, app_build, topic_count, updated_at`. The survey branch
  (`collect.php:232–311`) never reads or stores a skin at all (contrast the `event` branch, which
  normalizes and stores `skin`, `collect.php:333–349`).
- `histogram.php` aggregates across the whole table with no skin filter — and cannot filter, since
  there is no column: `histogram.php:44`: `SELECT ratings FROM surveys WHERE ratings IS NOT NULL AND ratings != ''`.
- Hardcoded endpoint verified exactly: `03e1:328`:
  `fetch("https://sexcapades.io/hosted/api/histogram.php?topic=" + encodeURIComponent(u))`.
- Prefix map gap verified. `collect.php:38–62` (`$PREFIX_TO_SKIN`) has 23 prefixes mapping to
  **22 distinct skins** (`flex` and `meta` both → `flexcapades`). The FETCH_HEAD skin directory
  (`app/data/skins/`) contains 25 skins; the three with no map entry are exactly the ones Gemini
  names: **`sagecapades`, `discoursecapades`, `metaindabacapades`** (his "sage, discourse,
  metaindaba").

## Defect 4 — No dev-host / QA-fleet exclusion — **PARTIALLY CONFIRMED**

Confirmed code facts:

- The survey send is deliberately not hostname-guarded. The function itself (`06d3:20–45`,
  `sxSendConsentedSurvey`) contains no host check of any kind, and `02a:394–402` states the design
  in a comment: "The survey sender (hw) is NOT routed through this path: its sends are
  user-consented data contributions, not analytics events, and **it is deliberately not
  hostname-guarded**."
- The survey payload carries no provenance to filter on later: `06d3:34–41` sends no `utm_source`
  and no `skin` (see Defect 3). A fleet/dev survey submission is therefore not merely unfiltered —
  it is *unidentifiable* after the fact.
- `collect.php`'s survey branch has no fleet exclusion. The only fleet filter in the file,
  `collect.php:383`: `$notFleet = "utm_source IS NULL OR utm_source NOT LIKE 'fleet%'";`, is used
  solely by the `get_stats` display counts (`collect.php:386–431`), not by survey ingestion or by
  `histogram.php`.

Why only partial — two citation/framing errors in Gemini's version:

- Gemini attributes the allowance to "`02a-taxonomy-models.js:399` explicitly allows
  `sxSendConsentedSurvey`". Line 399 sits inside the comment block about the *analytics* send
  path, and `sxSendConsentedSurvey` does not live in 02a at all — it is `06d3:20`. The comment he
  is paraphrasing is at `02a:394–402`.
- The analytics/event path is **not** open to any host: `02a:442–444` (`sxSendAnalytics`):
  `/* Counted hosts: sexcapades.io, www, capades.io, *.capades.io. Localhost/staging stay blocked. */ if (!/^(www\.)?sexcapades\.io$|^([^.]+\.)*capades\.io$/.test(location.hostname)) return;`.
  So "sends from any host including localhost/staging" is true of **survey contributions
  specifically**, not of the telemetry pipeline generally. The defect as it affects Tier 1
  (survey-table pollution) stands.

## Defect 5 — Flank double-counting & halved k-anonymity — **CONFIRMED**

- `histogram.php:11`: `$MIN_RATINGS = 20;` — exactly as cited.
- Both flanks are appended as independent values, `histogram.php:52–54`:
  `if (isset($r['give'])) $values[] = (float)$r['give']; if (isset($r['receive'])) $values[] = (float)$r['receive'];`
- The counter increments **per flank value**, `histogram.php:59–66`:
  `foreach ($values as $v) { … $bins[$bin]++; $total++; }`, and the gate compares that flank-count
  against the threshold, `histogram.php:130`: `if ($total < $MIN_RATINGS) { … }`.
- Arithmetic follows exactly as Gemini states: **10 respondents** who each rated both flanks
  produce `$total = 20` and pass a threshold presented (header comment, `histogram.php:5`) as a
  20-rating privacy threshold; give and receive land in the same bins, conflated.
- Extra inconsistency found while verifying (not in Gemini): the marker pass in the same file
  gates on a *respondent* count — `histogram.php:104–105`: `$totalSurveys = (int)$db2->querySingle("SELECT COUNT(*) FROM surveys"); if ($totalSurveys >= $MIN_RATINGS)` — so the
  two halves of one response use different units for the same named threshold.

## Defect 6 — Missing `marks` column & MNAR denominator bias — **PARTIALLY CONFIRMED**

**Code part — CONFIRMED:**

- `collect.php` never creates a `marks` column: it appears nowhere in the file — not in
  `CREATE TABLE surveys` (`collect.php:145–153`) and not in any migration (`collect.php:172–210`
  add `elapsed_seconds`, `topic_count`, `skin`, `profile_uuid`, `app_build` — no `marks`).
- `histogram.php` depends on it and silently degrades without it: `histogram.php:89`
  ("Reopen for marker pass (need marks column; tolerate its absence on old DBs)"),
  `histogram.php:96–103` (PRAGMA scan for a `marks` column; marker pass only `if ($hasMarksCol)`),
  `histogram.php:107`: `SELECT marks FROM surveys WHERE marks IS NOT NULL …`. On any DB created
  by the current `collect.php`, markers are always absent from the response.
- The client strips marks from the survey send: `05:709–712` calls the token builder with
  `includeName: !1, includeMarks: !1`, and the builder zeroes the mark byte when excluded
  (`05:703`: `l = i ? (…) : 0`). The builder's own comment confirms this is the only live caller:
  `05:690–693`: "Its only live caller is the anonymous survey send, which keeps
  includeName/includeMarks false". So Limit marks cannot be separated from numeric ratings in
  the collected data — doubly so, since the token's mark byte is suppressed *and* the server's
  expected `marks` column doesn't exist.
- The denominator is conditional, as cited: `histogram.php:47` skips every row that didn't rate
  the topic (`if (!is_array($ratings) || !isset($ratings[$topic])) continue;`), and no
  thorough-cohort / exposure-rate concept exists anywhere in `collect.php` or `histogram.php`.

**Simulation part — NOT VERIFIED (by design):** the `[SYNTHETIC seed=20261202]` figures
(true `p = 0.120`, `N = 400`; E1 `p̂ = 0.2244`, +10.4pp; E2 `p̂ = 0.1571`, +3.7pp) are outputs of
Gemini's own simulation, not facts about this codebase, and were not re-run per the tasking.
The premise the simulation encodes — users rate strongly-felt topics first (MNAR) — is a
behavioral assumption; nothing in the audited code either evidences or contradicts it. What the
code does establish is the precondition that makes the bias possible if the premise holds: the
only denominator the pipeline can currently produce is the conditional `n_rated(t)`.

## Defect 7 — No `created_at` or cohort / drift tracking — **CONFIRMED**

- `surveys` stores only `updated_at` (`collect.php:152`), and every upsert overwrites it:
  `collect.php:255–263` and `276–285` both end `updated_at = CURRENT_TIMESTAMP`. There is no
  `created_at`, `first_seen`, or epoch column for surveys. (`created_at` exists in the file only
  on `events`, `collect.php:161`, and `unmapped_fetishes`, `collect.php:168`.)
- No snapshot/epoch machinery exists: no occurrence of `epoch`, `snapshot`, `first_seen`, or
  cohort logic anywhere in `collect.php` or `histogram.php`. First-submission time for any
  profile is unrecoverable from the stored data, so cohort drift is undetectable — as claimed.

## Defect 8 — Privacy & quasi-identifier uniqueness — **CONFIRMED** (code facts)

- Full high-dimensional rating vectors are stored indefinitely, verbatim, one row per browser
  UUID: `surveys.ratings TEXT` (`collect.php:148`), bound directly from input
  (`collect.php:265`). No retention, purge, or aggregate-and-delete code exists in `collect.php`
  or `histogram.php` — the only `DELETE FROM surveys` in either file is the `profile_uuid`
  fallback at `collect.php:299`.
- Exact, un-noised counts are served live, per request, computed from the current table:
  `histogram.php:44–67` (full-table scan per request) and the response at `histogram.php:145–153`
  returns the exact `count` and exact `bins`. No rounding, quantization, or noise anywhere.
- The disclosure thresholds are as cited and lower than Gemini's proposed floor: histogram/marker
  data at `$MIN_RATINGS = 20` (`histogram.php:11`, and that 20 is itself flank-inflated per
  Defect 5), and `rung_times.php:14`: `$MIN_SESSIONS = 5;`.
- The differencing-attack / re-identification consequence is Gemini's (standard) inference from
  these facts rather than a code fact itself; it follows from live exact counts + a small
  threshold + persistent full vectors, all of which check out.

## Defect 9 — Zero anti-gaming / Sybil defense — **CONFIRMED**

Everything Gemini lists as absent is absent from `collect.php`'s survey branch
(`collect.php:232–311`): no rate limiting (no rate/throttle/429 logic anywhere in the file), no
session-maturity or dwell check, no validation of the `ratings` payload's content or topic IDs —
it is stored verbatim (`collect.php:265`). The only gates that exist are the ones consistent with
his "arbitrary client-generated UUIDs up to 50 KB" framing:

- UUID format only, `collect.php:224` (the check: non-`get_stats` actions
  require `preg_match('/^[a-zA-Z0-9-]{1,64}$/', $uuid)`), and UUIDs are client-minted
  (`02a:347–356`, `sxRandomUuid`/`sxAnonUuid`).
- Size cap only, `collect.php:248–253`: `if (strlen($ratings) > 50000) { … 'Ratings too large' }`
  — i.e. up to ~50 KB per fabricated profile is accepted.
- `profile_uuid`, when sent, gets the same format-only check (`collect.php:241–246`).

A scripted client minting fresh UUIDs can therefore insert fabricated profiles at whatever rate
the host allows; nothing in code would notice.

## Defect 10 — Closed-loop endogeneity / feedback loops — **PARTIALLY CONFIRMED**

**Code part — PARTIALLY CONFIRMED:**

- Popularity ordering of the rating surface is real, but at a different line than cited. Gemini
  cites `02g:435`; line 435 is `sxJsonFromElement`. The sort is at `02g:442–444`:
  `h.forEach(e => { e.topics = sxSortByScore(e.topics, e => sxTopicPopularity(topicIdByLabel[sxName(e)] || sxName(e))); }), h.splice(0, h.length, ...sxSortByScore(h, sxBranchMeanScore, e => e.name));`
  — every category's topics are reordered by `sxTopicPopularity`, descending
  (`sxSortByScore`/`sxCompareScoreDesc`, `02g:412–424`), and categories themselves are reordered
  by mean score. So what a user sees first is popularity-ranked.
- No countermeasures exist: no epoch freezing of weights, and no `sort_order_at_rating` /
  exposure-cohort field is captured by `collect.php` or the survey payload (`06d3:34–41`) —
  exposure at rating time is unrecoverable, as claimed.

**Where the claim overreaches:** the loop Gemini describes runs through *self-collected rarity*,
but the sort key is not the self-collected data. `sxTopicPopularity` (`02g:381–399`) resolves from
the skin file's scored popularity / `sxBlendedScore` (the FetLife/O6 blend) / `SX_O6_PRIORS` —
the `histogram.php` self-collected counts feed only a display row in the mark dialog
(`03e1:328–332`, `sxFillPopularitySources(r, e.count)`), not the sort and not any rarity weight.
So today the endogeneity is: external-popularity ordering shapes who rates what (plausible and
code-supported), while the specific self-reinforcing loop through Tier 1 rarity weights is a
**forward risk for the proposed design**, not a loop that is currently wired. The oscillation /
curiosity-rating dynamics are hypothesized behavior, not code-evidenced. Hence partial.

## Item 11 (housekeeping) — Hardcoded `$TOPIC_TOTAL = 404` — **CONFIRMED**

- `completion.php:24`: `$TOPIC_TOTAL = 404;` — used to bin completion percentages
  (`completion.php:76`: `$bin = (int)floor($tc / $TOPIC_TOTAL * $NUM_BINS);`) and reported back
  as `topic_total` (`completion.php:144`).
- `rung_times.php:15`: `$TOPIC_TOTAL = 404;` — used for banding (`rung_times.php:67, 100`) and
  as a rejection filter (`rung_times.php:78`: `if ($topics > $TOPIC_TOTAL || $secs > 12 * 3600) continue;`),
  so a session reporting more than 404 topics is silently discarded.
- Stale exactly as claimed: the live Sexcapades catalog is **370 topics** (counted from
  `FETCH_HEAD:app/data/skins/sexcapades.json`), and both endpoints are skin-blind (no skin
  parameter or column is consulted), so 404 is wrong for Sexcapades and meaningless for the
  other 24 skins.

---

# Prioritized Remediation Plan

Ordering key: **(a)** blocks Tier 1 eligibility entirely → **(b)** corrupts data being collected
now → **(c)** privacy/security exposure → **(d)** hygiene. Gate references are to Gemini §2.2's
Tier 1 Maturity Gate checklist (items 1–5, quoted in §2.2 of his paper).

### P1 — Defect 1 (a): replace the binary token with a versioned JSON survey payload
The histogram can parse literally nothing the app sends; until the wire format is a versioned
JSON object keyed by stable canonical `topic_id` — carrying scalar, `{give, receive}`, multi-pole
stance values, and an explicit numeric-vs-Limit indicator — there is no Tier 1 data at all.
**Gate:** item 1 (defects resolved); prerequisite for items 3–5.

### P2 — Defect 3 (a): skin isolation end-to-end
Add non-null `skin_id` + `catalog_version` to `surveys`, stamp them at ingestion (from the
client's active skin, not headers alone), enforce `WHERE skin_id = ?` in every aggregation, add
the three missing skins (`sage`, `discourse`, `metaindaba`) to the prefix map, and replace the
hardcoded `sexcapades.io` histogram URL in 03e1 with skin-aware API config.
**Gate:** items 1, 2 (skin-isolated snapshot).

### P3 — Defect 2 (a/b): one row per profile, keyed properly
Put `UNIQUE(skin_id, profile_uuid)` in the `CREATE TABLE` itself (not only in a migration guard
that fresh DBs skip), delete the by-design second profile-keyed insert, and have the client send
a stable per-profile salted hash so deduplication — and therefore every denominator — is sound.
**Gate:** items 1, 3 (deduplicated `N_cohort`).

### P4 — Defect 6, code part (a): persist marks; compute prevalence over the thorough cohort
Store an explicit numeric-vs-Limit indicator with each rating (no free-text notes), and define
Tier 1 prevalence over the thorough-rater cohort (profiles with ≥50% of the catalog charted),
publishing the exposure rate `r_exp(t) = n_t / N_cohort` alongside — replacing the conditional
rated-only denominator that the current histogram is limited to.
**Gate:** items 1, 3, 4, 5 (Limits excluded from `k_t`; `n_t ≥ 100` / ramp at 30; `r_exp ≥ 0.40`).

### P5 — Defect 4 (b): provenance tagging and dev/fleet exclusion
Tag every survey submission with environment/host and `utm_source` at send time, block
localhost/non-production hosts by default (opt-in dev flag), and exclude test/fleet cohorts from
any Tier 1 snapshot. Priority is elevated because pollution already in the table is
*unidentifiable* — every day without tagging adds rows that can never be cleaned retrospectively.
**Gate:** items 1, 2 (zero dev/localhost/fleet contamination).

### P6 — Defect 9 (b/c): ingestion anti-gaming
Add per-IP/subnet rate limits, server-side schema and topic-ID validation of the ratings
payload, and burst/dwell heuristics with anomaly review before any snapshot is published; a
single scripted client can currently fabricate profiles at line rate.
**Gate:** items 1, 2 (audited snapshot).

### P7 — Defect 5 (b/c): count unique respondents; raise the anonymity floor
Count one respondent per profile per topic for thresholds (positive interest as
`max(give, receive) > 0`, with give/receive kept as separate directional statistics), and raise
the floor to `k_min ≥ 30` respondents — the current flank-counted 20 can be 10 people.
**Gate:** items 1, 4, 5 (respondent-based `n_t`, `k_t`).

### P8 — Defect 8 (c): stop serving live exact counts; bound raw-vector retention
Publish only frozen epoch snapshots (optionally with rounding/quantization), separate the
aggregate-contribution consent from profile saving, and aggregate-and-purge raw rating vectors
on a rolling retention window instead of storing full fingerprints indefinitely.
**Gate:** items 1, 2 (frozen, versioned snapshot).

### P9 — Defect 7 (d, enabling): first-seen and epoch bookkeeping
Record `first_seen_epoch` alongside `updated_at` and build the immutable snapshot table
(`epoch_id`, `captured_at`, `cohort_rule`, `n_profiles`) — low urgency as a defect, but P4/P8
cannot be implemented without it.
**Gate:** item 2 (versioned epochs); supports items 3–4.

### P10 — Defect 10 (d): damp the feedback loop before rarity goes live
Freeze rarity weights per epoch with owner sign-off, cap epoch-to-epoch movement
(`|Δu| ≤ 0.10`) or EWMA-damp it, and record `sort_order_at_rating` / exposure cohort with each
submission so endogeneity can be measured rather than assumed. Not urgent today — the loop
through self-collected rarity is not yet wired (see Defect 10) — but must land *before* Tier 1
weights start influencing display.
**Gate:** items 1, 2 (frozen weights per epoch).

### P11 — Defect 11 (d): derive topic totals per skin
Replace the hardcoded `$TOPIC_TOTAL = 404` in `completion.php` and `rung_times.php` with the
per-skin catalog size (from the skin's `catalog_version`), so completion bins and rung-time
bands — and the >404 session rejection in `rung_times.php` — are correct for all 25 skins.
**Gate:** item 1 only (housekeeping; no gate item of its own).

---

## Score summary

| # | Defect | Verdict (pre-fix) | Post-fix state (2c4ffce9) |
|---|---|---|---|
| 1 | Wire-format break + byte overflow | **CONFIRMED** | Addressed in code |
| 2 | Duplicate-row / clobber bug | **CONFIRMED** (duplicate mechanism messier than described; branch currently dead because no client sends `profile_uuid`) | Behaviorally addressed; UNIQUE-constraint ask stands (failure mode is loss, not duplication) |
| 3 | Missing skin isolation | **CONFIRMED** | Addressed |
| 4 | No dev-host / QA-fleet exclusion | **PARTIALLY CONFIRMED** (true for survey contributions; analytics events *are* host-guarded; function/line misattributed) | Partial (host guard + utm_source stored; `fleet%` filter still display-only) |
| 5 | Flank double-counting & halved k-anonymity | **CONFIRMED** | Addressed in counting (dedup by profile_uuid); `$MIN_RATINGS` still 20, raise to 30 not taken |
| 6 | Missing `marks` column & MNAR bias | **PARTIALLY CONFIRMED** (code facts confirmed; simulation figures and MNAR premise not verified — simulation, not code) | Code addressed (marks column + token whitelist); simulation re-run exact (E1 0.2244, E2 0.1571); premise still an assumption |
| 7 | No `created_at` / cohort tracking | **CONFIRMED** | Addressed |
| 8 | Privacy & quasi-identifier uniqueness | **CONFIRMED** (code facts; attack consequence is standard inference from them) | Unaddressed |
| 9 | Zero anti-gaming / Sybil defense | **CONFIRMED** | Unaddressed |
| 10 | Closed-loop endogeneity | **PARTIALLY CONFIRMED** (popularity sort real, at 02g:442–444 not :435; loop through *self-collected* rarity not currently wired; dynamics hypothesized) | Unaddressed |
| 11 | `$TOPIC_TOTAL = 404` hardcoded | **CONFIRMED** | Addressed in completion.php (detection + 370 default); rung_times.php still hardcoded 370 |

**Totals (pre-fix): 7 confirmed, 3 partially confirmed, 0 refuted, 0 unverifiable (as whole defects). Post-fix: 6 addressed, 1 partial, 1 behaviorally-addressed-with-schema-ask-standing, 3 unaddressed. PHP unlinted, no live smoke — rides the next deploy-all; GEMINI-2026-12-02-09 stays Open.**
