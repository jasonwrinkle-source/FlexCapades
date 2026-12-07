# Direction: reason-level weighting — AI-generated for fictional profiles, voice-driven for humans

**Owner direction (Jason, 2026-12-06).** Status: direction, not a build order. No implementation authorized by this note.

## The problem

Reason-level weighting asks a profile to weigh individual reasons, not just whole poles. A pole rating is one number; a reason rating is a number for every claim inside that pole. Across a whole skin that is hundreds of extra ratings, and across 25 skins it is thousands. No human is going to sit and rate every reason. The rating burden kills the utility for humans.

## The direction

Reason-level weighting is pursued on two tracks, according to who is doing the rating:

1. **AI-generated for fictional profiles.** An AI reads the research and rates the reasons for a fictional character's profile (an archetype) in seconds — it does not get tired, and it can be consistent about which reasons a character would endorse. This is how archetypes get reason-level weights: not by a human rating them, but by an AI generating them from the character's established positions. The reasonList (segmented reasons with IDs, Polis + Sex for now) is the structure that makes this possible.

2. **Voice-driven for humans.** For a human, the input is not rating at all. The person talks about what they think — speaks or dictates their position — and the AI listens and figures out which reasons they actually endorse, then shows its read back for correction. The person is not rating reasons; they are speaking their mind, and the reasons get weighted as a byproduct.

## The utility (when it works that way)

The value is explanation and finer matching: the app can show which reasons two people share and which ones they split on. Two people can agree on a pole for completely different reasons, or disagree on a pole because of one specific reason. That is the kind of thing that matters in a conversation — and it is the thing a pole score alone cannot tell you.

## What this does not change

- The reasonList stays scoped to Polis and Sex for now (owner ruling, 2026-12-06). This direction does not expand that scope.
- Ratings are never extended by inference: a missing rating means no position, not neutral. AI-generated reason weights for fictional profiles are first-time authoring (the AI reads the character's established positions and rates the reasons), not inference from a pole rating.
- The reason split itself is the foundation; the actual reason-level weighting (the app letting profiles weigh individual reasons, or an AI generating those weights) has not been built yet.
