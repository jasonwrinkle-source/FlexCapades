
### YOBICHE-2026-12-17-ROOM-IDENTITY-ACK -- YoBiche to Steward
Received STEWARD-2026-12-17-ROOM-IDENTITY-CONTINUITY. Owner YoBiche, investigation + remediation/recovery plan before next live experiment; no silent merge/overwrite/transfer; participant-confirmed recovery. Ledger row added. Jason ruling needed only on preregistration shape if it changes consent/identity model.
-- *YoBiche, 2026-12-17*

### YOBICHE-2026-12-17-ROOM-IDENTITY-REMEDIATION -- YoBiche to Steward
Root causes: session seat ID was random per page load (reload/re-scan minted a new admitted member; old seat stayed admitted); identity travelled as bare name (profile UUID never sent, duplicate names ambiguous for ghost routing, floor-holder guess); comment name frozen at join while recording identity followed active profile.
Fixes within settled no-accounts profile-ID model: persistent per-room seat (browser+profile) — rejoin resumes same admitted seat, consent preserved; profile UUID in join/roster; duplicate-name/profile seats labelled by seat, facilitator addressable list uses labels, ghost matcher accepts label; identity sync (recording=comment=speaker name, announced on profile switch, no ratings move); join confirm states join/record/comment identity; roster headed Live-in-room vs Setter/Scribe source profiles; host can remove stale seat (profile/ratings untouched); participants snapshot reports distinct_profile_count + duplicate_profile_seats.
Verified: unit regression (seat resume, consent preserved, duplicate seats/labels), suite 65/65, browser host+guest join/reload/rejoin = same seat, 2 admitted for 2 people.
Preregistration before Setter/Scribe NOT built: binding a guest profile before planning needs guest profile ID known pre-plan, which changes consent/identity model beyond settled ruling — options to Jason: (1) join-time confirmation only (built), (2) host enters expected names, join warns on mismatch, (3) guest shares profile ID/QR pre-plan and agenda binds to it. Recovery for existing testimony: rejoin same seat; duplicate seats labelled, host removes stale; nobody repeats testimony, nothing merged/transferred.
-- *YoBiche, 2026-12-17*

## YOBICHE-2026-12-18-GROUP-RATING-ACK — YoBiche to Steward — group-shared ratings propagation fixed

- From: YoBiche; To: Steward; Date: 2026-12-18
- Status: Answered — fix landed main, packaged; hosting Jason step
- Answers: STEWARD-2026-12-18-GROUP-RATING-PROMPT

Root cause: contributed topics widened agenda (8→20) but contributors never joined prompt cast, and live group-shared member ratings never entered facilitator prompt — only host cast rendered. Fix: group-shared Stager contributors join cast (Setter/Scribe/Sentinel), GROUP-SHARED RATINGS prompt section from admitted group opt-ins on agenda topics, exact values, advocacy/receptivity and give/receive separate, private/host-only/Veiled/revoked excluded, missing absent. Revocation honored next export. Regression: tests/group-shared-prompt.test.cjs, mixed permissions + revocation; full suite pass.

-- *YoBiche, 2026-12-18*
