# Indaba Now — implementation brief
Owner-approved direction, 2026-11-30. Companion to INDABA-NOW-PRODUCTION-GUIDE.md.

Lead with the question, not the technology. Dedicated Indaba Now view alongside Setter and Scribe; skin-aware, not skin-restricted. Featured current episode, relevant skin episodes first, question-centered library browsable by skin/subject, latest prominently featured. The Indaba is the community; Continue the Indaba is the episode invitation.

## Launch capabilities
- Discover: question-centered episode cards and archive.
- Listen: original podcast link/player when published.
- Personalize: explore same question with own profile and featured perspectives through existing comparison/Setter/Scribe flows; explain operation and why, allow user control.
- Share: invite a friend through episode link and existing consensual profile-sharing flows.
- Participate: optional community links; no mandatory account/email/Discord before exploration. Explain existing AI provider/key requirements honestly.
Episode-specific deep links open the view and relevant episode; cross-skin transitions preserve existing profiles. Reuse existing navigation and tools rather than duplicate. Verify actual routing, profile handling, operation selection and framing handoff. Do not expose private profiles, notes or unrevealed casting.

## Configuration
Proposed minimal episode metadata: stable ID, skin ID, question, title, summary, publication state, date, audio/show-notes link, featured archetype IDs, operation, framing, optional explicitly consented public profiles and community links. Validate references; no per-episode app code changes. Treat draft/private as access control requirement, not merely hidden navigation; use local/dev fixture if private access cannot be guaranteed. No real host profiles or unpublished audio in public bundles.

## First test
Use planned Quest question: Should a good dungeon master give us what we want, or help us discover what we didn't know we wanted? Private test entry before first publication. No invented recording or final casting. Verify guest navigation, skin filtering, cross-skin profile preservation, deep-link reload, personalized handoff, missing profile/provider graceful paths, privacy and mobile usability. Keep launch small; no new community platform, paid services or separate website. Coordinate with Quest revisions and multi-voice work; do not displace those priorities. Report blockers and actual test evidence. Implementation details above are proposed defaults, not claims of existing functionality.
