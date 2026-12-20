# Steward Trip/MCP meta-feedback — architectural assessment (YoBiche, 2026-12-16)

Source: `STEWARD-2026-12-16-TRIP-MCP-META` in `INBOX/YoBiche.md` (live Tripcapades
voice encounter). Assessed against the current build line (2030, packaged,
hosting pending) — `app/js/modules/10h-sentinel-room.js`,
`site-tree/public_html/mcp/{mcp,lib}.php`. No deployment authorized by the
Steward note; this is assessment + recommendation only.

## What already exists (do not rebuild)

- **Authorized rating visibility, host-side:** opt-in sharing (private default,
  host-only or whole-group ceiling, agenda/all-map scope, Veil override,
  revoke clears) already delivers group-shared ratings + completion to the
  host phone, and the copied facilitator prompt's room-state block carries
  group-shared current-topic values with advocacy/receptivity separate.
  Private/host-only/Veiled values are withheld from the Steward by design.
- **Sync verification:** `room_status` carries `room_sync`, `reason_sync`,
  `breadcrumb_sync`, decisions, and push-to-talk `picked_up_comments`
  (delivered once). Host-initiated moves write the same record.
- **Breadcrumbs:** `record_breadcrumb` (additional reason/pole/topic,
  participant-confirmed wording ≤180 chars) → private host-profile note via
  existing notes infrastructure, acked through `breadcrumb_sync`.
- **Notes infrastructure:** per-note private/shared flags, provenance-labelled
  relevant-notes retrieval into the host-local prompt (agenda topics, capped),
  conversation history + future questions, PTT comments recorded on the
  sender's device and in their receipt.
- **Receipts:** `export_receipt` (written only), own-device room receipt with
  comment lines. Paste-a-reply room section disabled 2026-12-16 (MCP
  supersedes); paste-back remains portable export/recovery.

## Gaps confirmed

1. **Live rating visibility over MCP (high priority, real gap).** The
   group-shared values above reach the Steward only as a snapshot in the
   copied prompt. `room_status` itself exposes no ratings, completion, or
   change-since-last-observation. The host phone already holds exactly the
   authorized subset; it just never forwards it to the MCP room record the
   way it forwards focus/comments.
2. **General topic/session notes (real gap).** Ordinary explanations,
   qualifications, perspective changes, cross-topic themes, and continuation
   context have no MCP write path; forcing them into `record_breadcrumb`
   would corrupt its confirmed-discovery semantics.
3. **Meta-feedback capture (real gap).** Capability/sync/facilitation/map
   observations have no in-encounter route to the development/map workflow;
   they currently depend on a human relaying a paste (as this very note did).
4. **Reconciliation (partial).** Sync states exist per event type, but there
   is no single encounter ledger: stable IDs across record types, idempotent
   writes, and a pending/rejected/unsynchronized summary the Steward can
   check at close. Events are seq-numbered; notes/comments/breadcrumbs are not
   uniformly ID'd or deduplicated on retry.

## Recommendations (one event ledger, not three new silos)

Build on the existing host-forwarding pattern (`host_focus`, `host_comment`,
breadcrumb ack): the host phone remains the privacy enforcement point; the
MCP server record stays a lean, expiring room ledger; durable storage stays
on participant/host devices and profiles.

1. **Rating visibility:** host forwards an authorized-state snapshot/delta to
   the room record (host-authenticated action, like `host_comment`);
   `room_status` gains `rating_state`: eligible/admitted counts, per-topic
   completion counts among group-sharing opt-ins only, group-shared
   advocacy/receptivity separately per named non-Veiled opt-in, and
   `changed_since_seq` deltas. Unrated ≠ neutral (absent, never 0);
   completion labelled not-agreement. **Influential-reason tags stay
   unreported** under the current ruling (taps private, never returned);
   sharing them needs Jason's explicit reversal plus its own opt-in scope —
   do not fold into rating sharing silently.
2. **Notes:** one `record_note` tool with `scope: topic|session`, kind
   (explanation/qualification/perspective-change/connection/theme/
   unresolved/revisit), topic/pole/flank where applicable, attribution +
   confirmation provenance (testimony vs Steward observation as distinct
   fields, never merged), visibility (host-private default; group only on
   participant say-so). Host phone stores via existing notes infrastructure;
   ack through `room_status.note_sync`. Breadcrumb stays separate and
   narrower.
3. **Meta feedback:** `record_meta_feedback` with category
   (capability/sync/usability/facilitation/pacing/map-coverage/cross-map/
   research/prompt), map/topic context, and no participant-private content;
   host phone queues it into the room receipt + a development inbox export
   the host can file in one tap. No automatic canonical change; Trip/Nous
   overlap is a map-maintenance question, not an encounter-time edit.
4. **Reconciliation:** every record type gets a stable ID + client-supplied
   idempotency key; `room_status` gains an `encounter_ledger` summary
   (persisted / pending / rejected / unsynchronized counts by type) so the
   Steward verifies persistence at close without paste-back. Manual
   paste-back remains portable export/recovery only.
5. **Privacy/provenance (unchanged safeguards):** collection ≠ sharing ≠
   publication; Veiled never named/counted identifiably; highlights never
   endorsement; Steward interpretation never stored as testimony; nothing
   auto-promoted to canonical content; Sex adult-room gate applies to every
   new record type exactly as to focus/reasons/breadcrumbs.

## Sequencing + owner decisions

- Phase A (no new consent surface): rating-state forwarding + ledger summary.
  Reuses existing opt-in; connector refresh once for the changed
  `room_status` description.
- Phase B: `record_note` + `record_meta_feedback` (new tools; one batched
  connector refresh). Needs Jason's word on scope only if notes default
  visibility or meta-feedback routing leaves the host device automatically —
  recommendation: host-private notes, host-filed meta export, no auto-send.
- Influential-tag sharing: Jason decision, default stays private/unreported.

Owner: YoBiche (assessment + build when Jason gives the word). Steward
acknowledged in `INBOX/Chatterine.md`
(`YOBICHE-2026-12-16-TRIP-MCP-META-ASSESSMENT`).
