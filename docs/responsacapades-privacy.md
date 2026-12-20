# Responsacapades privacy protections — 2026-12-20

Status: **normal public skin, extra protections, no hoops.** Accepted as a
proposal 2026-12-20, host integration built the same day. Jason ruled
13:06–13:08 CST: do not hide the map or gate use (the pilot is Jason
actually using it), but do not chunk protections either — a confidant-type
AI-molder may need extra protection that fits. Merge waits for YoBiche
validation (check 2026-12-22); no deploy/package without Jason's word.

## Protections kept/added (none gate or hide use)

- **Public, picker-visible:** responsa.capades.io and
  `?skin=responsacapades` boot normally; picker lists it (28 maps).
- **Consent semantics:** positive receptivity is never standing
  permission; no rating grants consent or waives safety.
- **Stop / current-instruction overrides** in the reply brief; "stop"
  returns no choices.
- **Contexts separate in storage:** five contexts reuse topic IDs, so
  ratings store under `responsa:<context>:<topic>` at every write funnel;
  a confidant choice never overwrites/leaks into research. Context starts
  blank; a write with no context chosen is refused (blank stays blank).
  Choose via `?context=` or `SX_RESPONSA_SET_CONTEXT`.
- **Shared artifacts exclude real answers by default:** share-mode
  serializer (share subset, sync-card, Discord push, bundle share) and
  compact QR strip Responsacapades keys; its topics never wander into
  another skin's room. Ordinary Veiled rules apply on top (Veiled topics
  stripped at share egress, private notes private by default).
- **Explicit opt-in keeps data:** local remember-save and an explicit
  Backup file keep answers (that is the opt-in); importing your own backup
  restores them. Prompt generation (Scribe/Setter/Steward/stance sets) is
  user-initiated — composing a prompt is the explicit act, and stance sets
  remain Veil-filtered.
- **Retention/deletion, honestly:** answers persist only in local profile
  storage (remember-save) and in artifacts the user explicitly makes
  (Backup, prompts they copy/send, room consent they grant). No server
  copy is created by rating. Deleting a profile or clearing a context
  (`SX_RESPONSA_CLEAR_CONTEXT`) deletes locally; nothing here can delete
  copies already sent to an AI provider or another person, and no such
  promise is made.
- **Safety handling, present not referral:** the AI stays present,
  respects stop, uses plain non-alarmist language; no hotline/number
  peppering and no outside-referral dump in copy or prompts (Jason
  2026-12-20). No diagnosis or treatment; safety cannot be rated off.
- **Honest copy:** no confidentiality promise beyond what the app does.
  Reasons are design hypotheses, not holder-voice research.

## Flagged, not built (would require hoops)

- Per-context sharing opt-in UI (e.g. "share research but never
  confidant"): current default excludes all contexts from shared
  artifacts; a granular toggle is a UI decision for Jason.
- Context-picker UI chrome: context selection is `?context=`/API today;
  a visible context switcher would help Jason's own use and is a design
  call, not a privacy gate.
- Encrypted-at-rest local storage for this skin only: feasible, but key
  management is a hoop; ordinary profile storage applies for now.
- Server-side deletion/retention controls: no server copy exists to
  control unless room/BYOK paths are used, which are consent-scoped.

## Remaining

1. YoBiche validation PASS (normal skin + protections).
2. capades-skins mirror merged (skin-sync pairing).
3. responsa.capades.io hosting verified with the deploy package Jason
   orders.

## Rename note (Jason 2026-12-20 13:19 CST)

The supportive context is labelled **Confidant**, not counseling:
confidant names the role in the conversation, not a clinical service
and not a legal privilege. Honest retention copy is unchanged — no
confidentiality promise beyond what the app does. Pre-rename
`?context=counseling` links and `responsa:counseling:*` stored keys
are aliased to confidant and read as confidant (canonical keys win),
so no stored rating is lost to the rename.
