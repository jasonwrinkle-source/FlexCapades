# Feasibility Study: An Adaptive Intelligence for the Live Indaba

**Prepared for:** Jason Wrinkle
**Prepared by:** Clawdia, 2026-11-29
**Method:** Direct inspection of the code and data in `Sexcapades-Web` and `capades-skins`, building on the 2026-11-29 Flexcapades research briefing. Every claim about current capability below is tied to a file or data structure actually examined. Where something was not traced end-to-end, that is stated.

---

## 1. Feasibility verdict

**The short answer: the vision is feasible in stages, and the first genuinely useful stage is much closer than the full vision — but the system that exists today is a *solo, asynchronous, single-device* application, and almost everything with the word "live" in it has to be built.**

Three tiers:

**Possible now (with the existing app, no new infrastructure):**
- A moderator-side assistant that works from *ratings and text the moderator supplies*: given the room's profiles (already collectable via the existing file/link/QR sharing), the pair-comparison machinery can already identify where a room agrees, disagrees, and on which flank. An LLM (the app already has a BYOK LLM pipeline) given a session's topic, the room's ratings on it, and the topic's research text can already produce "possible underlying disagreement" hypotheses of the kind Scribe produces — because that is, mechanically, what Scribe already does with profiles and research, minus the live transcript.
- Cross-skin *candidate* connections computed offline from the existing text corpus (see §3): the raw material — 1,700 topic questions (~168K characters), hovertip pole texts (~587K characters), and ~3.4 MB of structured research documents — already exists in machine-readable form. Nothing computes relationships from it today, but nothing needs to be *authored* before computation can start.

**Possible with substantial development (months-scale, new components):**
- A live session layer: a shared room state (participants, their profiles, a session topic queue, timestamped rating snapshots) synchronized across devices. This is a new backend and a new data model (see §7). The current server surface is three small PHP endpoints (analytics collect, completion, histogram); there is no session, room, or sync infrastructure, and profile sharing today is manual transport — files, links, QR codes.
- Transcript-aware assistance: live speech transcription feeding an LLM that maps utterances onto the topic/pole vocabulary of the active skin and flags candidate underlying topics. Technically standard in 2026 (streaming ASR + LLM), but it is a new pipeline end to end, and its *reliability* — not its construction — is the real risk (§5).
- Scene Setter evolving into an adaptive assistant: its current form (a pre-scripted guide generated from profiles before a session) is architecturally a *one-shot generation from static inputs*. Making it adaptive means giving it a live input feed and a suggestion loop — a new mode, not an extension of an existing loop, because no loop exists.

**Speculative / not currently groundable:**
- Reliable automated detection that a conversation is "going in circles," that a participant is "beginning to reconsider," or of mood shifts — as *measurements*. These can be offered as low-confidence LLM impressions over a transcript, but there is no validated signal in the existing data for any of them, and presenting them as detections rather than impressions would overclaim.
- Any cross-skin relationship the system asserts *on its own authority*. The taxonomy contains zero explicit cross-skin links (verified: no cross-reference fields exist in any skin JSON; the only `links` fields are external URLs on sample profiles). Every cross-skin connection an AI proposes will be an inference from text similarity and research content — sometimes a deep one, sometimes a pun. The system can rank and present candidates; it cannot, on current data, *certify* them. A human-curated link layer would change this (Stage 2, §8).

**The single most important structural finding:** the rating model is already on Jason's side about receptivity. Receptivity is stored **per pole, per topic** in every profile (payload → ratings → topic → `{advocacy: {...}, receptivity: {...}}`), and openness is a *derived, per-topic* ratio recovered from those pairs — the data model has no global openness field and cannot express "this person is just closed-minded." The constant openness observed across topics in the *archetype* data (e.g. a Polis archetype whose receptivity is exactly 0.40 × advocacy on topic after topic) is an artifact of how archetypes were authored — one openness value applied while composing them — not a constraint of the model and not how a live participant's ratings behave. Subject-dependent receptivity is not a feature to add; it is what the format already records. See §6.

---

## 2. Existing capability inventory

What the current code and data actually provide, verified by inspection:

**Data layer (capades-skins + app/data/skins, byte-identical copies):**
- 22 skins, 1,700 topics, each with: a question (all 1,700 now have one), named poles with hovertip texts written as steelmanned position statements, a category, and a widget geometry encoding how the poles relate (monopole / linear / trilinear / triangle / diamond / radar).
- Per-skin research documents (22 docs, ~3.4 MB): per-pole reasons and sourced statistics (§3 of each), archetype research (§4), gap analyses (§5). Polis research is additionally embedded in the skin and machine-consumed by Scribe; Sex research (730 entries) is machine-consumed by Scene Setter and Scribe story mode.
- `app/data/topic-descriptions.json` (~88 KB) and `alias-tables.json`: engine-side topic description and term-alias data, currently used by the app's display/import paths.
- Archetypes: 300+ fully-rated position-bundles across the skins, each a coherent holder whose ratings span (nearly) its whole skin.

**Rating and comparison engine (app/js/modules):**
- Per-pole advocacy (−100…+100, negative = aversion) and receptivity stored per topic; intensity derived as the signed largest-|advocacy| pole (first pole wins ties); receptivity derived from per-topic openness by exact-fraction round-half-even at authoring/import time (`02o2-stance-scales.js`, `02o1-node-engine.js`, profile payload format).
- Pair machinery: per-pole comparison on both flanks (advocacy and receptivity never blended), direction never contracted, pole topics counted in aggregates, match lists, group/shared appetite as the member minimum, circle-minus as a disagreement measure.
- Ratings are editable at any time in the app (it is a profile editor; profiles persist in localStorage and export/import as `.CapadesIO` files, share links, and QR codes — `05c-share-qr.js`, `06c*` importers). Nothing timestamps or versions a rating: a profile is a snapshot with no history.

**Generation layer:**
- A working BYOK LLM pipeline (`10b` BYOK core; OpenAI and Google Gemini endpoints present): the app already composes structured prompts from profiles + skin data, calls a user-keyed model, and renders the result. This is the single most reusable component for an Indaba assistant.
- Scribe (`05b`, `05b2-scribe-prompts.js`): generates an illustrative indaba from selected voices (profiles/archetypes), a topic, and — for Polis — the research layer via `sxTopicResearchText` in all four operations (cross/straight/minus/full_arc). Input is profiles and topics; there is no transcript input and no notion of a session in progress.
- Scene Setter (`05d-scene-setter.js`): generates a pre-scripted guide (Sex: play guide; Polis/Flex: moderation plan) from profiles and skin config, once, before a session. No live inputs, no feedback loop, no consumption of Scribe output.
- Lexical-matching precedent: the import pipeline (`06c1`) normalizes and stems terms (`sxNormalizeTermText`, `sxStemFetishTokens`) to map free text (external profile formats) onto the topic vocabulary. Crude, skin-internal, but a working example of text→topic mapping in the codebase.

**What does not exist (verified by absence):**
- No cross-skin links, shared pole vocabulary, or shared topic identifiers: topic IDs are per-skin prefixed (`xpo`, `xdh`, `xqu`…), pole keys are skin-local slugs, and no field in any skin JSON references another skin.
- No embeddings, semantic index, or search over the topic/research corpus.
- No server-side session, room, account, or multi-device sync: the hosted API surface is analytics (`api/collect`), `api/completion`, `api/histogram`. No WebSocket or event-stream code; timers in the app are UI timers.
- No speech transcription, no audio handling, no transcript data type anywhere.
- No rating history, timestamps on ratings, or change-tracking: movement over time is representable only by comparing two exported snapshots manually.
- No moderator role, console, or session object: "session" exists only as the Scene Setter's generated document.

---

## 3. Cross-skin relationships (Question 1)

**What exists that could support discovery:**

1. **A large, uniformly-structured text corpus.** Every topic has a question and steelmanned pole texts; every pole of the stance skins has researched reasons. Cross-skin relationship discovery is, computationally, a *text-matching problem over unusually good text*: the hovertips and research reasons state positions in their holders' own terms, which is exactly the material semantic similarity needs. (Corpus sizes in §2.)
2. **Structural rhyme.** The skins share design grammar: category shapes recur (authority, evidence, identity, method), widget geometries recur, and the advocacy/receptivity/intensity frame is universal. An AI can exploit this: two topics in different skins with the same geometry and rhyming pole structure are candidates in a way two random texts are not.
3. **Archetypes as bridges.** Archetypes are coherent bundles *within* a skin; there are no cross-skin archetypes. But archetype *descriptions* (the `about` texts and §4 research) sometimes name the same human concerns across skins (institutional trust, risk posture), giving text-level bridge material.
4. **The research documents' own cross-references.** The §5 gap analyses and §2 framings occasionally name cross-domain parallels in prose (e.g. the research record notes where a position in one skin is "the same fight" as in another). These are sparse, human-authored, and high-precision — seed data, not coverage.

**Could an AI identify plausible relationships not explicitly represented?** Yes — this is the part of the vision best supported by current technology. Embedding the 1,700 topics' question+pole texts and retrieving nearest neighbors across skins will surface real connections (the evidence-standards family: Fores Scripture & Authority ↔ Experi Standards of Discovery ↔ Lingua Rules & standards; the personhood family: Nous Who counts? ↔ Bio What counts as alive ↔ Voca Identity & Boundaries). An LLM reranking pass over embedding candidates, given both topics' full pole texts and research reasons, can separate most deep connections from most superficial ones.

**What distinguishes a meaningful connection from a superficial similarity — and the honest limits:**
- *Shared vocabulary is the main false-positive source.* "Authority," "energy," "freedom," "balance" mean different things in different skins; embedding similarity alone will propose puns. Mitigation: require the LLM pass to articulate the *shared underlying question* in one sentence and cite the specific poles on both sides that encode it; reject candidates where it cannot.
- *The strongest signal is pole-structure alignment*: a connection is meaningful when not just the topics but the *disagreement shape* matches — e.g. both topics split holders into "credentialed authority decides / distributed practice decides / charismatic exception." This is checkable against the data (pole texts), not just vibes.
- *Validation is possible against the archetype layer within skins, but not across skins*: there is no ground-truth set of cross-skin links to measure precision against. Building one (Jason/YoBiche curating a few hundred candidate pairs) is a prerequisite for trusting the machinery — this is Stage 2 in the roadmap, and it is human work, not model work.
- **Bottom line for Q1:** candidate generation is feasible now, offline, from existing data. *Certified* relationships require a curated link layer that does not yet exist. The system should therefore ship candidates as *suggestions with stated reasons*, never as map facts.

---

## 4. Live conversation awareness (Question 2)

**Input-by-input realism:**

| Input | Available today? | What it would take |
|---|---|---|
| Pre-session ratings (profiles) | **Yes** — profiles exist, shareable by file/link/QR, comparable by the pair engine | A room-collection flow (roster import exists on one device; a session would want them gathered deliberately) |
| In-session / post-session re-ratings | **Mechanically yes** — the app edits ratings live on a device | A session snapshot model (timestamped copies) to make changes *visible as changes*; today re-rating silently overwrites |
| Participant text/comments | No channel exists | A lightweight per-session text input (web form / the app itself); low technical difficulty, real moderation/privacy design questions |
| Moderator notes | No | Trivial technically (a text field in a moderator console); high value per unit effort |
| Live speech transcription | No | Streaming ASR service + consent/recording framework + speaker attribution (diarization is the unreliable part); the heaviest input to build and the most sensitive |
| Participant-flagged agreements/disagreements/questions | No | Simple structured buttons in a participant view; high signal, low noise, fully consensual — arguably the best value input after ratings |

**Greatest-value combination:** pre-session profiles + **timestamped in-session re-ratings on the session's topics** + participant-flagged moments + moderator notes. That combination gives the system structured, consented, low-noise data about *positions and their movement* — the thing Flexcapades is actually about — without recording anyone's voice. Transcription adds the *content* of what was said, and with it most of the cost, consent burden, and error surface; it belongs in a later stage, and the study's roadmap treats it as optional rather than foundational. A system built on ratings + flags + notes can recognize "the room's disagreement on this topic is actually located in topic Y" from rating geometry alone (see §5); a transcript is needed only to notice it *before* anyone re-rates.

---

## 5. Recognizing underlying disagreements (Question 3)

**Could an AI do this? Two different mechanisms, with different reliability:**

**Mechanism A — rating-geometry inference (deterministic, available early).** When a room's profiles are known, the pair/group machinery can compute, for the session topic, the actual disagreement structure: who disagrees, on which poles, on which flank. It can also compute the same for *candidate underlying topics* (from the cross-skin candidate layer, §3): if the room is nearly unanimous on the surface topic's poles but sharply split on a linked topic's poles, that is a *computed* observation, not an interpretation: "on Immigration enforcement you mostly agree; on Role of the state — where you split 4–3 with high intensity — you don't." This is the most trustworthy form of the vision, and it needs no transcript at all. Its limit: it can only find underlying disagreements that are *topics in some skin* and only among participants who rated them.

**Mechanism B — transcript interpretation (LLM, later, probabilistic).** Given a transcript, an LLM can map claims onto poles ("that argument is the distributed-practice pole of Lingua's authority topic") and hypothesize underlying frames (authority, autonomy, evidence). This is genuinely possible with current models and genuinely fallible: the model will sometimes find frames that aren't there, flatten a participant's actual point into the nearest pole, or import the research layer's framing over the speaker's own. 

**Principal risks:**
- *Imposition*: telling a participant their argument is "really about X" when they experience it as about Y is the fastest way to make the technology feel like a manipulation — precisely what the design principle forbids. The system must never have the standing to overrule a participant's self-understanding.
- *Pole-flattening*: mapping a novel position onto the nearest existing pole erases exactly the contributions the Indaba values (the ones that complicate). The taxonomy is a lens, not a census of possible views.
- *False pattern-matching*: LLMs are eager hypothesizers; in a long transcript they will find "underlying disagreements" at whatever rate the prompt invites. Calibration (ask for few, high-confidence candidates; require quoted evidence) is a design requirement, not a nicety.
- *Privacy and chilling effects*: transcript-aware tooling changes what people say. This is a governance question before it is a technical one.

**How uncertainty should be communicated (design requirements, not options):**
- Every system observation is phrased as a *possibility with its evidence*: "Possible underlying topic: Role of the state (Polis). Basis: the room splits there 4–3 (ratings), and two comments invoked what government is *for*. Confidence: medium. — Show to room / Keep private / Dismiss."
- Suggestions go to the **moderator only**, by default; the moderator decides whether the room ever sees one. Nothing is announced to the room by the system.
- Rating-geometry observations (Mechanism A) may be stated plainly because they are computed from the room's own data; transcript interpretations (Mechanism B) must always carry the "possible" framing and a quoted basis.
- Participants can correct the record: a "that's not my position" flag on any mapping that concerns them, which both fixes the session state and generates the evaluation data Stage-testing needs.

---

## 6. Receptivity and intellectual movement (Question 5)

**Jason's principle is correct, and the data model already agrees with it.** Verification, from the profile format itself: a profile's payload stores, *for each topic separately*, an advocacy dict and a receptivity dict over that topic's poles (plus each flank's intensity). Openness is not a profile field at all — it is recovered per topic as the receptivity/advocacy ratio. Nothing in the format can express a global receptivity trait; the engine's decode path (`sxDecodeTopicStance`, 02o2) reads stance per topic. The appearance of trait-like openness in the archetype library is an authoring artifact: archetypes were composed with a single openness value applied across topics (spot-verified: one Polis archetype's receptivity is exactly 0.40 × advocacy across sampled topics; the Dharma/Tech/Voca completion work in November 2026 likewise used one standing openness per archetype). Real participants rating topic-by-topic will produce per-topic receptivity that varies by subject — which is precisely the phenomenon Jason wants to track. *(Consequence for the earlier research briefing: its §9 observation that "openness behaves as a trait of the holder" should be read as a fact about the archetype corpus, not about the model or about people. Flagged here so the record is corrected in both places.)*

**Could in-session re-rating indicate intellectual movement?** Yes, with strict interpretation discipline:
- The meaningful unit is the **per-topic delta between timestamped snapshots**: advocacy movement on a pole, receptivity movement at constant advocacy ("I still disagree, but I can hear it now" — for the Indaba's purposes, arguably the most valuable signal the platform can produce), and intensity change (a topic becoming louder or quieter for someone).
- Receptivity-up/advocacy-constant is a *real, measurable* event in this data model and almost impossible to detect by observation alone — a moderator cannot reliably see "she still opposes it but is now genuinely considering it." This is the strongest single argument for the ratings-based (transcript-free) version of the adaptive system.
- **What a delta does not mean:** persuasion (a rating can move because the participant clarified their own view, because the widget was imprecise the first time, because they are tired, or because they want the session to end). Deltas are *prompts for the moderator's attention*, not measurements of belief change. The system should label them "movement," never "progress" or "agreement gained," and should never score participants on them.
- **Other useful signals:** participant-flagged moments ("this changed how I see it" is a flag a participant can be offered — self-reported, consented, unambiguous); question-asking behavior (a participant rating an underlying topic they hadn't rated before — *new position-taking* is itself movement); and session-level aggregates (the room's circle-minus on a topic shrinking or growing).

**Practical requirement:** snapshots. The current profile format has no timestamps or history, so a session layer must store *copies* — profile-at-T0, profile-at-T1 — under the session, leaving the participant's own profile untouched unless they choose to keep changes. That is a small, clean addition: the format needs no change at all; only the session store does.

---

## 7. Adaptive moderation assistance (Question 4) and architecture (Question 6)

### 7.1 What the assistant could reasonably offer a moderator

Mapped to Jason's list, with the mechanism that would produce each:

- **A clarifying question for the actual disagreement** — LLM-generated from the surface topic + the candidate underlying topic's pole texts and research reasons (the same prompt material Scribe already assembles). *Feasible early; quality depends on the candidate link being right.*
- **A related topic from another skin** — from the cross-skin candidate layer (§3), presented with its one-sentence shared-question rationale. *Feasible once the candidate layer exists.*
- **An unconsidered position** — the cheapest reliable suggestion in the whole design: the poles of the *current* topic that no participant advocates and no one has mentioned. This is a set difference over data the system already has — no inference at all. The archetype holding that pole can be offered as its steelmanned voice (or lent to Scribe to voice it).
- **A possible point of common ground** — computed: poles/topics where the room's advocacy already converges, or shared-appetite minima that are high. *Deterministic; available early.*
- **A conflated distinction** — from pole structure: when discussion treats two poles as one (detectable in transcript mode; in ratings mode, when the room's ratings on two linked topics are inconsistent in an informative way). *Transcript version is probabilistic; treat as impression.*
- **A question to help participants understand one another** — Scribe's indaba form already generates exactly this genre (each voice's position with reasons, meeting points, gaps, open question). A "steelman prompt" — "ask each side to state the other's strongest pole" — can be templated from the topic's research reasons without any live analysis.
- **A pause / revisit / change-direction suggestion** — from session state: time-on-topic vs. the Scene Setter plan's allocation, movement deltas flatlining, intensity concentrating. *The timing signal is real (the plan exists; elapsed time is a fact); the judgment to act on it stays human.*

**Detection claims, honestly graded:**
- *Going in circles*: in transcript mode, an LLM can notice repeated claim-pairs; reliability is moderate and false positives are cheap if phrased as impressions. In ratings mode, a proxy exists (no rating movement + no new flags over N minutes) but it measures stillness, not circularity. Offer as impression only.
- *A new distinction has emerged*: transcript mode can flag a distinction participants are using that the taxonomy lacks — genuinely valuable (it is how the taxonomy grows) and reasonably detectable as "recurring phrase/concept not mappable to a pole." Keep a human in the loop; log candidates for the skin-gap process (the item-55 pattern).
- *Participants beginning to reconsider*: the ratings-mode signal (receptivity deltas) is real and is the honest version of this. The transcript version (hedging language, "I hadn't thought of…") is impression-grade. Never present either as a fact about a named person to the room; receptivity movement is the moderator's private cue to invite, not to announce.

**Automation boundary:** everything above is a *suggestion to the moderator*. Nothing should address the room directly, insert itself into the discussion, score or rank participants visibly, or act on a timer without the moderator. The system's output surface is a moderator console; its authority ends at the moderator's screen.

### 7.2 Architecture

**Reusable as-is:** the skin data and research corpus; the rating/pair engine (it runs client-side today and its core functions — decode stance, pair comparison, intensities — are the computation the assistant needs); the BYOK LLM pipeline (prompt assembly + provider calls + rendering); Scribe's prompt construction and indaba form; Scene Setter's plan format (the session's intended arc is the natural scaffold for adaptive suggestions: deviation is measured against the plan).

**New components:**
1. **Cross-skin candidate index (offline build).** Embeddings over topic question+pole texts for all 1,700 topics; cross-skin nearest neighbors; LLM rerank with a required one-sentence shared-question rationale and pole citations; output a candidate-link table (topicA, topicB, rationale, pole mapping, confidence). Rebuilt when skins change — the existing packaging pipeline (build-bundle, check-skin-sync) is the natural home. A curated subset becomes *approved links* (human-reviewed); the rest remain candidates.
2. **Session service (backend).** A small service holding: session (id, skin, plan reference, moderator), participants (display name + consented profile snapshots), timestamped rating snapshots, flags, moderator notes, suggestion log. Transport can start as simple HTTPS polling from the PWA — the app is already a PWA talking to a PHP host; WebSockets are an optimization, not a prerequisite. This is the largest genuinely new piece: hosting, identity-by-consent (no accounts needed if session codes + display names suffice), and data-retention rules.
3. **Moderator console (client).** A view — plausibly a new Scene Setter mode — showing: the plan vs. elapsed time; the room's current disagreement map on the active topic; movement since session start (per-topic deltas, anonymized-by-default aggregates with per-person detail only where participants consented); a suggestion feed (each suggestion with basis, confidence, and Show/Private/Dismiss); and one-tap actions (send topic to room displays, open a re-rating round on a topic, invoke Scribe on the current voices for a steelman interlude).
4. **Suggestion engine (server or BYOK client).** Two producers: (a) *deterministic producers* over session state (unconsidered poles, common ground, movement summary, plan deviation) — no LLM, fully reliable; (b) *LLM producers* (clarifying questions, underlying-topic hypotheses from notes/flags/transcript excerpts) — BYOK pattern reused, prompts assembled from the same research-text machinery as Scribe (`sxTopicResearchText` is the template). Keeping the producers separate is what lets the UI label confidence honestly.
5. **(Later, optional) Transcript pipeline.** Streaming ASR + diarization + a mapping pass (utterance → candidate poles with quotes). Isolated behind the same suggestion interface, so the rest of the system neither needs it nor trusts it more than its labels say.

**Data model:** no change to profiles or skins is required. New objects are all session-scoped: `Session`, `Participant` (session-local), `Snapshot` (profile copy + timestamp + phase: pre/during/post), `Flag`, `Suggestion` (producer, basis, confidence, moderator disposition — the disposition log doubles as the evaluation dataset). Live discussion state = the session object + latest snapshots + the plan; context across a long discussion is maintained as *structured state* (topics visited, suggestions made and their dispositions, movement table), which an LLM producer receives as a compact briefing rather than a raw transcript — this is both cheaper and more reliable than long-context transcript stuffing, and it mirrors how Scribe already consumes profiles rather than prose.

**Roles, stated precisely:** *Scribe today* constructs illustrative conversations from profiles, offline from any session. *In the adaptive system* Scribe becomes an on-call instrument the moderator can invoke mid-session ("voice the unconsidered pole as its holder would") — a new invocation context, using its existing machinery unchanged. *Scene Setter today* writes the plan before the session. *In the adaptive system* the plan becomes the session's scaffold, and a new adaptive mode — call it Scene Setter Live — consumes session state to suggest deviations from its own plan. The pre-scripted generator itself does not become adaptive; a sibling mode grows beside it. Conflating the two would misdescribe both.

---

## 8. Illustrative live Indaba scenario

*Hypothetical walkthrough. The participants, dialogue, and session are invented to show the mechanics; the topics, skins, and data structures are real.*

**Setup.** Eight participants, Polis skin, session topic: Immigration & Borders — specifically Border Enforcement. Before the session, each participant shares their Polis profile (QR at the door; two decline — they participate unrated, which the system records as "no position data," not as neutrality). Scene Setter has generated the moderation plan: 10 minutes framing, 25 on the main topic, 15 on an adjacent topic, 10 closing.

**Minute 12.** The discussion is energetic but stuck: two participants keep restating enforcement positions at each other. The moderator's console shows a deterministic observation (no inference): *on Border Enforcement, the room's rated members largely converge — 5 of 6 advocate the same pole, moderately. The sharpest split in the room's profiles is on* **Democracy & Government: Role of the state** *(intensity high on both sides)* — and Role of the state is a candidate-linked topic (approved link; rationale: "both topics turn on what enforcement authority is *for*"). The suggestion card offers the moderator a clarifying question drafted from the linked topic's research reasons: *"Is the disagreement here about the border — or about what the state may legitimately do to anyone, anywhere?"* The moderator judges the moment right and asks a version of it. The room's energy changes; one participant says, "I don't actually care about the fence. I care that nobody voted on the powers."

**Minute 20.** The moderator opens a two-minute re-rating round on Role of the state (participants adjust ratings on their phones; snapshots are timestamped). Deltas: advocacy barely moves — nobody was persuaded about the state — but receptivity rises on both sides' rival poles. The console's movement summary says exactly that and nothing more: *"Movement: receptivity up on Role of the state; advocacy unchanged."* The moderator, seeing the room can now hear each other on the underlying topic, spends the adjacent-topic slot there instead of on the planned topic — a deviation the console notes against the plan.

**Minute 38.** A participant raises a point about language — "half this argument is what we even call people who cross" — and the console's candidate layer offers (unapproved candidate, medium confidence, rationale shown) Lingua's Dialect & identity topic on naming and belonging. The moderator keeps it private, but uses it to ask one question. It lands; the flag button gets its first use: a participant flags the moment as "this changed how I see it."

**Close.** Post-session snapshots are taken. The session record — plan, deviations, movement table, flags, suggestion dispositions — is the artifact: not a verdict on anyone, but a map of where the room actually was, where it moved (in receptivity, not agreement), and which underlying topic did the work. Nobody was scored; nobody was announced as "reconsidering"; the one system suggestion the room heard was a question the moderator chose to ask.

---

## 9. Staged development roadmap

**Stage 0 — Offline candidate atlas (no live anything).**
- *Capabilities:* cross-skin candidate links with rationales; a browsable "underlying topics" atlas for moderators preparing sessions.
- *Inputs:* existing skin JSONs + research docs only.
- *Development:* embedding pipeline + LLM rerank (§7.2.1); a static report/page. No app changes.
- *Risks:* pun-connections and overconfident rationales. *Test:* Jason/YoBiche blind-review a sample of 100 candidates; measure the fraction judged meaningful. Below ~50% meaningful, the rationale/citation requirements get stricter before anything ships.
- *This is the initial prototype.* It is buildable now, cheap (one offline pass over ~750K characters of topic text), and it de-risks everything downstream: every later stage consumes this layer.

**Stage 1 — Moderator's prep-and-debrief assistant (still no live session).**
- *Capabilities:* given a session topic and the participants' profiles (collected by existing transports), produce a moderator brief: room disagreement map, unconsidered poles, common ground, candidate underlying topics (from Stage 0), Scribe-generated steelman interlude on request; after the session, a movement report from pre/post profile snapshots compared by the existing pair engine.
- *Inputs:* profiles before and after (manual collection), moderator's topic choice.
- *Development:* snapshot-diff tooling (new, small — the pair engine does the math; the new part is timestamped snapshot handling); a brief generator reusing Scribe/BYOK plumbing. No backend.
- *Risks:* low. *Test:* run it on real Indaba sessions; the moderator rates each brief item "used / useful / wrong." This stage alone delivers most of the vision's *value* — discovering underlying disagreement — at a fraction of the cost, because pre/post snapshots plus the candidate atlas already expose it.

**Stage 2 — Curated link layer + session state (first backend).**
- *Capabilities:* approved cross-skin links (human-reviewed subset of Stage 0 candidates, stored as data — the first explicit cross-skin structure in the system); a session service with participants, live snapshot collection (in-session re-rating rounds), flags, and a moderator console showing movement and deterministic suggestions in real time.
- *Inputs:* live ratings and flags via participants' own devices; moderator notes.
- *Development:* the session service and console (§7.2.2–4, deterministic producers only); consent and retention design; link-layer data format + skin-sync integration.
- *Risks:* session plumbing reliability in real rooms (Wi-Fi, devices, dropouts); consent design done badly would poison trust. *Test:* pilot Indabas with a friendly room; success = moderator uses at least one system observation per session and participants report no sense of being monitored or scored.

**Stage 3 — LLM producers in the live loop.**
- *Capabilities:* clarifying questions, underlying-topic hypotheses from moderator notes + flags + rating geometry, conflated-distinction impressions — all moderator-private, confidence-labeled, evidence-cited.
- *Inputs:* Stage 2 state + moderator notes (still no transcript).
- *Development:* LLM suggestion producers reusing BYOK; the suggestion/disposition log becomes an evaluation loop (accept/dismiss rates by producer and confidence band).
- *Risks:* hypothesis imposition; suggestion spam. Mitigations are design-level (rate limits, confidence floors, moderator-only). *Test:* disposition analytics + participant interviews; kill any producer whose "used" rate stays low.

**Stage 4 — Transcript awareness (optional, last).**
- *Capabilities:* utterance→pole mapping with quotes; circularity and new-distinction impressions; automatic session summaries grounded in the structured state.
- *Inputs:* consented audio → streaming ASR + diarization.
- *Development:* the whole pipeline, plus the governance (consent, retention, deletion) that must precede it.
- *Risks:* the highest in the program — diarization errors, misattribution, chilling effects, privacy. *Test:* only in rooms that opt in with full knowledge; measure mapping corrections by participants ("that's not my position" flags) as the primary quality metric.
- *Honest note:* Stage 4 is the only stage whose *value over Stage 3* is unproven. It should be built only if Stage 3 sessions show moderators wanting content-level awareness they cannot get from notes and ratings.

---

## 10. Hard questions and limitations

1. **The cross-skin layer has no ground truth.** Until humans curate links, every cross-skin claim is a hypothesis. The system's integrity depends on never letting candidate links harden into displayed facts by repetition — a UI and data-governance discipline, not a model property.
2. **The taxonomy is a lens with edges.** Novel positions will be flattened to nearest poles by any mapping process. The Indaba philosophy values the contributions that complicate; a system that files them under existing poles works against that unless "unmappable" is a first-class, celebrated output.
3. **Receptivity deltas are easy to over-read.** Widget imprecision, mood, fatigue, and politeness all move ratings. The movement signal is real but noisy at the individual level; it is most trustworthy in aggregate and as a moderator's cue, never as a per-person verdict. There is also a gaming hazard the moment participants learn movement is watched — hence: never scored, never announced.
4. **Consent is the load-bearing wall.** Profiles contain intimate data in some skins; even in Polis, a person's full rating set is a political fingerprint. Session collection must be opt-in per session, purpose-limited, and deletable — and two of the eight people in the scenario declined. A design that punishes declining (worse experience, visible outsider status) would betray the belonging principle. The unrated must remain full participants.
5. **The room is not the map.** All rating-geometry inference covers only rated participants and rated topics. A confident, unrated speaker can dominate a session the system thinks is settled. The console must display its own coverage ("6 of 8 rated; conclusions cover the rated") as prominently as its conclusions.
6. **LLM framing risk.** The research layer is steelmanned by design, but an LLM summarizing "the room's disagreement" can subtly tilt — choosing which pole's language to describe the split in. Prompts must describe splits in pole-neutral terms and quote the skin's own labels.
7. **Cost and key custody.** Live LLM producers multiply BYOK calls; whose key, whose budget, and what happens when the key's owner is a participant? The BYOK pattern works for solo generation; a room session needs an explicit answer (moderator's key, most plausibly).
8. **Evaluation is genuinely hard.** "Did the system help the room understand itself?" has no automated metric. The disposition log and participant self-reports are proxies. Anyone claiming more is selling something.
9. **What might simply not work:** diarization in a lively room (overlapping speech, no microphones) may stay too unreliable for pole-mapping at any reasonable cost; the candidate atlas's precision may top out below usefulness for the subtler connections (the evidence-standards family will be found; the truly surprising ones are precisely those text similarity is worst at); and moderators may find even a good suggestion feed distracting in the live moment — in which case Stages 1–2 (prep and debrief) are the product, and the live console should be abandoned without regret. The staged path is designed so that outcome is a success, not a failure: each stage is worth having on its own.

---

*End of study. Grounded in the repositories as of 2026-11-29 (Sexcapades-Web main at d1a774cc). Nothing in this document modifies any system; it is a feasibility assessment for Jason's decision.*

---

## Addendum (2026-11-29, later the same day): GibberWear — a live rating channel already exists in development

The main study was written before Jason directed attention to the GibberWear specifications held in this repo (`GIBBERLINK_SPECIFICATION.md` v1.1, "Aligned with the GibberWear watch, 2026-11-15"; `GIBBERWEAR_RATINGS_WIDGET_SPECIFICATION.md` v1.0; `GIBBERWEAR-HANDSHAKE-BRIEF.md`). The GibberWear repo itself was not available to this study; what follows is grounded in those specs and in queue item 3 (GibberWear/Scene Sentinel track). **This addendum revises three claims of the main study.**

**What GibberWear is.** A Wear OS smartwatch client paired with the Muse/Sexcapades-Web host ("Scene Sentinel" on the host side) over **GibberLink**: GGWave ultrasound chirps (18.5–20 kHz, 2–5 m range) as the primary transport, BLE mirroring the same protocol 1:1. The host is the web client — i.e., a phone or browser in the room; the acoustic channel is device-agnostic (any speaker/microphone pair can chirp or listen), which is the sense in which adaptation to phones is already contemplated in the design: watches are the wearable terminals, the phone-hosted app is the room's receiver and conductor. Watches are provisioned with attributed UIDs (`CFG:<KEY>:...`, ACK-confirmed), and room joining by QR under the roster cap is already ruled in the queue.

**The live rating loop is specified end-to-end:**
- The host pushes a rating prompt to one or all watches in real time: `PROG:<TARGET>:<TOPIC_ID>:<WIDGET>:<TIMEOUT>` — the watch wakes, haptics fire, and the topic's widget (all geometries, W1–W8, 1–8 poles) appears.
- The participant composes in a **Draft State** (rings glow amber; nothing transmits) and commits with a deliberate **physical wrist roll** (IMU-detected, with false-gesture rejection). Draft-then-commit is an intent affordance: a transmitted rating is a considered act, not an ambient leak.
- The commit returns as **timestamped, attributed telemetry**: `RATE:<UID>:<TOPIC_ID>:<VALUES>:<TIMESTAMP_MS>` (with a compact acoustic form). The host therefore receives exactly the stream §6 of the main study said would need inventing: per-participant, per-topic, per-pole values with timestamps — snapshot deltas are a host-side subtraction.
- A pre-programmed **choreography** (`CH_ADD`/`CH_ARM` + periodic `SYNC` pulses) lets the host schedule a sequence of prompts across all watches in millisecond alignment — Scene Setter's plan, executed as timed prompts.
- A separate instant gesture channel (`TAP`/`DBL`/`HLD` = green/yellow/red) plus host-initiated check-ins (`CHK`) gives a low-bandwidth live sentiment/flag signal — the "participant-identified agreement/disagreement" input class of §4, already designed.

**Revisions to the main study:**
1. **§2 inventory / §1 verdict ("no live input channel; session layer must be built")** — qualified. No *network* session backend exists (that stands), but a **room-local live rating channel exists in specification with a watch implementation aligned to it (2026-11-15)**. Stage 2's work shrinks accordingly: the transport, prompting, attribution, and timestamping are designed; what remains is host-side session state (ingesting RATE streams into snapshots), the moderator console, and the Indaba-specific semantics. The single-room case may never need a cloud backend at all — the host in the room *is* the session server. Multi-room/remote sessions still need the network layer.
2. **§8 scenario** — the "re-rating round on phones" is, in the GibberWear design, a `PROG` broadcast and a roomful of wrist rolls: seconds, eyes-up, no phones out. The scenario's mechanics stand; its friction drops.
3. **Roadmap Stage 2** — dependencies change: GibberWear host integration (Scene Sentinel's Indaba mode) replaces "build a session service" as the critical path; consent design remains (provisioning is attribution, and attributed live telemetry raises the same governance questions as §10.4 — a watch that can be prompted by the host must be as easy to silence as to wear; the spec's abort affordance and draft privacy are good starts).

**Honest caveats:**
- **The receptivity flank is not in the RATE format as specified.** RATE carries one integer per pole (the rings/widgets encode enjoyment/heat/endurance-style flanks for Sex/Flex topics, and 0..100 pole values for the W3–W8 stance geometries). Live *advocacy* deltas are covered; live *receptivity* deltas — the signal §6 prized most — would need a second prompted pass (rate the topic again as receptivity) or a widget/format extension. Small, well-defined work, but it is work, and the distinction should not be blurred.
- **Scale is one room.** Acoustic range is 2–5 m; BLE is room-scale. That fits an Indaba gathering and does not fit a distributed one.
- **Status is "in development."** The GibberLink spec is aligned with a real watch (the handshake brief shows device-level work), but this study could not inspect the GibberWear repo, and host-side Indaba integration does not exist yet. Treat the channel as *designed and partially built*, not shipped.

**Also resolved since the main study:** the briefing's open question about "Debate KF + Debate MS" was answered in YoBiche/Jason's review commit `27daa98` — KF = Kink Factor, MS = Match Score (the score-terms module defines `debateKF` and `debateMS`).

**Repo inspection update (2026-11-29, later still):** Jason provided the GibberWear repo (`jasonwrinkle-source/GibberWear`, HEAD `09fa714`) and the watch-side code was read directly (source inspection only — the clone tripped an execution-risk check, so nothing was built or run). The caveat above can be upgraded: **the watch implementation is substantially built, not merely specified.** Verified in code: `MainActivity.handleIncomingMessage` implements CFG (provisioning, persisted, ACK-confirmed), PROG (topic/widget prompt, draft cleared, haptic), CHK, HEAT, and LPM; `GibberLinkEngine` runs a real GGWave codec for ultrasound send/listen; `BleServer` mirrors the protocol over BLE GATT; `sendWristRoll` emits the full `RATE:<uid>:<topic>:<values>:<timestampMs>` over BLE plus the compact high-density form over ultrasound; all ten widget types (rings, switchbox, simplex with barycentric renormalization, W4–W8 radars) are implemented with draft state — nothing transmits before the roll. Two gaps against the widget spec: **no CH_ADD/CH_ARM/SYNC choreography branch** was found in the message handler (timed prompt schedules are specified but not yet in the watch code), and the repo's README is stale (it describes the earlier send-only version). No test sources exist in the repo. Host-side (Scene Sentinel) sending of these packets from Sexcapades-Web was not verified in this pass.

**Correction (2026-11-29, later):** the host side has now been verified, and it narrows the paragraph above and §8's framing. Scene Sentinel (`app/js/scene-sentinel.js`, `scene-sentinel/02-watch-link.js`) sends **CFG, CHK, and HEAT only — it never sends PROG**: no `PROG:` payload is constructed anywhere in `app/js`, and there are no CH_/SYNC sends. HEAT is sent only after a CFG ACK and only when a heat value was attached to that CFG send. The host code states the intent (~line 1241): the app holds the clock and fires check-in pulses; the watch is never asked to run a timer over GibberLink. So the watch's PROG *handling* is real but has no sender: live rating prompts require host-side PROG sending to be built (a Sexcapades-Web build item, recorded as resolved in GibberWear's ACTIVE-QUEUE item 2). Any sentence in this study or the companion ChatGPT report that describes the host pushing PROG prompts today should be read as describing the protocol's design, not the host's current behavior.
