# Questcapades — Autonomous AI Dungeon Master
Living development brief, 2026-11-30. Owner-endorsed direction, not a claim of implemented capabilities or an order to begin a major build.

## Ambition
A persistent autonomous AI DM capable of running months-long campaigns, with humans primarily playing their characters rather than co-managing the game. The players should experience a dungeon master, not a collection of software systems. Questcapades provides a player-understanding layer.

## Responsibilities
- Game intelligence: established rulesets, dice, encounters, combat, character progression and authoritative state.
- World memory: persistent locations, NPCs, relationships, inventories, chronology and consequences.
- Creative intelligence: independent narrative vision, improvisation, pacing, meaningful agency.
- Player understanding: declared advocacy and receptivity per topic/pole, observed gameplay preferences, and player-confirmed discoveries. Observations are hypotheses, not facts; never silently overwrite declared ratings. Distinguish player enjoyment from character behavior and contextual effects. Respect boundaries, privacy and consent.

Serve the players, the world and the story. Personalize the adventure without making the universe revolve around the players. Honor boundaries, indulge established preferences, expand through receptive exploration. Learn how to delight players without losing the capacity to surprise them. Preserve world logic and meaningful consequences rather than guaranteeing desired outcomes.

## Ruleset direction
Primary: faithfully support established tabletop RPGs, with versioned rules and lawful access to source materials. Later experimental mode: AI-developed mechanics suited to complementary player preferences, explicitly distinguished from established rules. Do not silently change rules mid-game.

## Prototype and podcast experiment
Use an existing ChatGPT session as the initial experimental DM, before commissioning a major build. Verify actual ruleset availability and capabilities. Give it substantial responsibility, including dice, character management and campaign state where feasible; human correction remains available. Use auditable random rolls and explicit state checkpoints where possible. Do not assume durable autonomous memory or reliable hidden logs in ordinary chat.

Two investigations: (1) can AI replace a human DM, and (2) can Questcapades-informed personalization enrich the experience? Start with a manageable adventure, then test persistence across sessions. Record interventions, distinguishing rules/state/continuity failures, creative shortcomings and normal player feedback. Evaluate player agency, pacing, consistency, enjoyment and operational burden.

Before play: independently rate Quest, compare profiles, use Scene Setter/Scribe to explore the central question, and establish the DM mandate. During play: record creative choices and intended preference-informed or exploratory interventions contemporaneously, without revealing spoilers; a private log requires a genuinely separate storage mechanism, otherwise defer that aspect or use a spoiler-marked record. After play: independently reflect and revisit ratings before revealing the decision log. Compare anticipated enjoyment, actual enjoyment, DM choices and discoveries. Failure is informative; no claim of causal proof from a single pilot.

Potential follow-up episode: After the Dice Have Fallen. Link to INDABA-NOW-PRODUCTION-GUIDE.md.

## Eventual architecture (proposal, not implementation commitment)
AI orchestration supported by dedicated rules retrieval/validation, random-number tools, persistent game-state storage, campaign/world memory and a Questcapades adapter. Player learning should be inspectable and correctable, and should distinguish evidence from inference. Keep authoritative game state separate from generated narration. Evaluate existing tools before building replacements. Let prototype failures determine priorities. No new major build commissioned by this brief.


## Owner-approved success criteria and current gate (2026-11-30)

Fulfillment: deliver existing enjoyment. Expansion: discover new enjoyment. Emergence: discover shared enjoyment not predicted by either individual profile. Owner values new enjoyment more than merely understanding another's enjoyment, and endorses emergence as a meaningful possibility. Observe these qualitatively before inventing new metrics or algorithms. The DM must honor boundaries and not treat receptivity as consent.

Current gate: defer major AI DM work pending Quest question/pole/widget revisions, independent review, and owner/Shel rating experience. See QUEST-RATING-COHERENCE-FINDINGS-CHATGPT.md. Activity enjoyment, direct preferences and convention advocacy/receptivity are distinct constructs. Verify actual profile semantics before DM integration. Pilot should be rewarding as directed discussion even without listeners and test practical campaign utility. Purchased rulebooks are not automatically licensed for redistribution; verify lawful private use and any public/broadcast use separately. No redistribution or new build authorized here.
