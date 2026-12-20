# Research data dictionary

Statistics collection as ruled by Jason, 2026-12-20 ("collect the lot").
Export: `site-tree/research_export.py` writes CSV + JSON with salted
re-hashed UUIDs and small-cell suppression (aggregate cells n < 20
dropped). Never collected: private words, Veiled material, free-text
notes, names, email, IP addresses, fingerprints.

## Tables (collect store, `flexcapades_data.db`)

### events — navigation analytics, always on, never gated
One row per whitelisted event: `gate_passed`, `picker_landing`,
`engine_landing`, `quickstart_started/completed`, `scan_started`,
`qr_sheet_shared`, `session_stats`, `ghost_confirmed`,
`ghost_dismissed`, `room_joined`, `room_rated`, `room_stayed`,
`skin_switched`. Columns: anonymous per-browser `uuid`, `skin`,
`utm_source`, server `created_at`, `elapsed_seconds`/`topic_count`
(session_stats), stamps `app_build`, `catalog_version`
(`skin@build`), `device_class` (phone/tablet/laptop/desktop/small),
`entry_view`, `language`, `return_interval`
(first/same-day/week/month/longer), `skin_path` (session skin-switch
path, `>`-joined, last 12). Join funnel reads
scan_started → room_joined → room_rated → room_stayed.

### surveys — opt-out contribution, current row per profile
Numeric `ratings` JSON by topic ID, whitelisted `marks`, `reasons`
JSON: per topic a list of `{reason_id, pole_key, flank, weight,
source, discussed}` — IDs only, no reason text. `reason_set_version`
and `catalog_version` stamp the catalog the IDs belong to.
Veil-filtered; summary topics excluded; two topic IDs hard-excluded.

### survey_snapshots — append-only history of every survey submission
Same payload as `surveys`, one row per submission, timestamped.
Rating changes, reversals, and test-retest stability live here.

### topic_exposures — exposure denominator, order, dwell, latency
One row per topic shown per flush: `skin`, `topic_id`,
`catalog_version`, `order_index` (presentation order in session),
`shown_count`, `rated` (0/1), `revisions` (write count),
`dwell_ms`, `latency_ms` (first rating minus first shown; null if
unrated). Unrated here means shown-and-not-rated; absent means never
shown. Missing is never neutral.

### reason_exposures — reason exposure
`skin`, `topic_id`, `reason_id`, `pole_key`, `flank`, `state`
(shown/highlighted/discussed/prompted), `shown_count`,
`catalog_version`.

### room_close_stats — host-reported room aggregates
`skin`, `room_size`, `facilitator_type` (human/ai/none), `operation`,
`completion`, `duration_seconds`, `topics_focused`,
`catalog_version`. No content, no identities.

## Relay store (`sentinel_relay.db`)

### room_close_stats — relay-observed aggregates at expiry/close
`closed_at`, `duration_seconds`, `seats_admitted`, `seats_waiting`,
`envelopes`, `focus_count`, `rating_count`, `comment_count`,
`close_kind` (expired/closed). No room code, no seat IDs; sealed
envelopes are deleted as before.

## Retention
Statistics tables are retained indefinitely for longitudinal research
unless Jason rules otherwise; room envelopes/seats/clocks purge at
room expiry (6 hours without activity) as before. Identifiers are
pseudonymous UUIDs; exports re-hash them with a server-side salt and
suppress small aggregate cells.
