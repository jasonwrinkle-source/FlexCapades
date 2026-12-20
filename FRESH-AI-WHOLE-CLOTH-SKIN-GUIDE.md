# Whole-Cloth Skin Creation Guide — for a fresh AI

> **For:** a fresh AI (a new account, no prior work on this project) creating a brand-new
> skin from scratch, with full research, in the standardized format, so the Scribe can use it.
> **Lives in:** both the main repo (Sexcapades-Web) and the skins repo (capades-skins).

---

## 0. CLEAN-ROOM WARNING — READ FIRST. DO NOT SKIP.

**Do NOT look at prior work in this repository.**

- Do **NOT** open, read, or copy from any existing skin file (any `*capades.json`),
  any existing research document, or any prior skin in this repo or the main repo.
- Do **NOT** browse the `skins/` directory, the `research/` directory, or any existing
  skin to "see how it is done," to reuse topics, archetypes, wordings, or framings.
- Create this skin **WHOLE-CLOTH from your own knowledge of the domain**. Every topic,
  pole, archetype, sample, and piece of research must be your own original work.
- This repository is the **DELIVERY location** for your finished skin, not source material.
  You are delivering *into* it, not reading *from* it.
- The **only** exception is this guide itself and the schema described in it. Use the
  schema below to shape your output. Do **not** open an existing skin file to check the
  schema — the schema is fully specified here.
- **Why:** a skin must be original. Reading prior work contaminates it — topics, framings,
  and wordings leak across skins. Clean-room creation is the rule, not a suggestion.

If you are tempted to peek at an existing skin "just for the format," re-read the schema
in §2 instead. It is complete. Do not peek.

**Seeded provenance (owner ruling, 2026-12-20).** If your commission is not
clean-room — you were shown the registry, filenames, guide examples, or another
skin's format before building — say so plainly in your provenance declaration.
Seeded work is admissible when declared and independently reviewed; clean-room
is reserved for re-research of existing skins. What fails is an undeclared
exposure or a clean-room claim your work does not support (§7.2).

---

## 1. What you are building

A **skin** is a map of one domain — one way of looking at the world — expressed as
topics a person can rate, plus the profiles (archetypes and samples) that embody
positions on those topics, plus the research that backs the positions.

- A skin covers **one domain** (for example: politics, chemistry, dance, food, faith).
  Pick the domain you were asked for. Do not widen it to cover everything.
- A skin has **topics** (the things a person rates), grouped into **categories** and
  **subcategories**.
- A skin has **archetypes** (the named, emblematic positions — the "ideal types" of the
  domain) and **samples** (concrete example profiles). Archetypes and samples are both
  full profiles with ratings on the skin's topics.
- A skin has a **meter word** (one word that names what is actually rated, in the
  domain's own terms — for example `conviction`, `stake`, `sensibility`). Generic
  `preference` / `importance` / `appeal` only where that is truthfully the thing
  rated (§7.2). Meter words need **not** be unique across skins; reuse is fine.
- A skin has **full research** (§3): the reasons and statistics backing each position,
  so the Scribe can list the backing instead of inventing it.
- A skin is delivered as **one JSON file** plus **one research document** (§6).

A skin is **not** a list of opinions. It is a structured map: every topic has poles
(the distinct positions on it), every archetype/sample has ratings on the topics, and
every position has reasons and statistics behind it in the research.

---

## 2. The standardized skin file format (JSON)

Deliver one JSON file named `<prefix>capades.json` (for example `poliscapades.json`,
`chemcapades.json`). The prefix is short, lowercase, and matches the skin's subdomain.

### 2.1 Top-level keys

| Key | What it is | Required |
|---|---|---|
| `name` | The skin's display name, English (e.g. `"Poliscapades"`). | Yes |
| `skin` | The skin id, lowercase (e.g. `"poliscapades"`). Same as the filename minus `.json`. | Yes |
| `domain` | The domain the skin covers, in plain words (e.g. `"politics"`). | Yes |
| `meter` | The meter word (§1). One word. | Yes |
| `about` | One short paragraph: what this skin is for, in plain words. | Yes |
| `categories` | Array of categories (§2.2). | Yes |
| `samples` | Object keyed by sample id (§2.4). Archetypes live here too (kind `"archetype"`). | Yes |
| `scribe` | The Scribe prompt template (§2.5). | Yes |
| `sceneSetter` | The Scene Setter prompt template (same shape as `scribe`, or a short object with `prompt`). | Yes |
| `defaultLayout` | Saved node positions for the map. **Omit it.** The app computes a layout if absent. Existing skins carry a precomputed one; it is not required for a new skin. | No |

Do not add other top-level keys. Keep the file to this schema.

### 2.2 Categories, subcategories, topics

```
categories: [
  {
    "id": "cat-economy",            // short stable id, lowercase, hyphenated
    "name": "The Economy",          // English name — refer to it by name, never by id, in prose
    "subcategories": [
      {
        "id": "sub-economic-order",
        "name": "The economic order",
        "topics": [ ...topic objects (§2.3)... ]
      }
    ]
  }
]
```

- Use English names for categories, subcategories, and topics. In prose, refer to a
  topic by its English name, never by its id.
- A category may have subcategories, or it may hold `topics` directly. Prefer
  subcategories when a category has more than ~8 topics.
- Aim for a skin of roughly **40–110 topics**. Fewer than 30 is thin; more than 130 is
  unwieldy. (Existing skins range widely; stay in the workable band.)

### 2.3 A topic

Every topic is an object. The required fields are `id`, `name`, `question`, `poles`,
`widget`, `risk`, `research`. The rest are strongly recommended.

```json
{
  "id": "xpo0001",
  "name": "Economic Structure",
  "question": "How should the economy be organized — by the state, the market, or the commons?",
  "poles": [
    {"key": "the-state-command-redistribution", "label": "The State (Command & Redistribution)"},
    {"key": "the-market-capital-price-discovery", "label": "The Market (Capital & Price Discovery)"},
    {"key": "the-commons-civil-society-mutual-aid", "label": "The Commons (Civil Society & Mutual Aid)"}
  ],
  "hovertip": {
    "issue": "How should the economy be organized — by the state, the market, or the commons?",
    "poles": [
      {"label": "The State", "text": "Centralized public planning, taxation, and regulation."},
      {"label": "The Market", "text": "Private ownership, free enterprise, and price discovery."},
      {"label": "The Commons", "text": "Peer-to-peer resource pools, cooperatives, and mutual aid."}
    ]
  },
  "research": {
    "the-state-command-redistribution": {
      "reasons": "only the state can redistribute at the scale inequality requires; markets left alone concentrate wealth, and then political power with it; public provision treats essentials as rights rather than purchases.",
      "statistic": "A real number, its source name, and its year (§3.3) — or exactly: No reliable statistic found.",
      "move": "a case where state provision visibly failed the people it was meant to serve while a decentralised alternative served them.",
      "reasonList": [
        {"id": "R:xpo0001:the-state-command-redistribution#1", "text": "only the state can redistribute at the scale inequality requires", "source": "research"},
        {"id": "R:xpo0001:the-state-command-redistribution#2", "text": "markets left alone concentrate wealth, and then political power with it", "source": "research"},
        {"id": "R:xpo0001:the-state-command-redistribution#3", "text": "public provision treats essentials as rights rather than purchases", "source": "research"}
      ]
    }
    // …one entry per pole, keyed by pole key — see §2.6…
  },
  "glyph": "M3 6h18v12H3V6zm0 4h18m-9-4v12",
  "glyphLabel": "economic order matrix",
  "risk": false,
  "widget": "triangle",
  "source": "RESEARCH.md §3.1.1",
  "communities": [
    {"network": "Reddit", "name": "r/PoliticalDiscussion", "url": "https://www.reddit.com/r/PoliticalDiscussion/"}
  ],
  "archetype": null
}
```

Field notes:

- `id`: short stable id, lowercase. Use a skin prefix (e.g. `xpo` for Polis) plus a
  zero-padded number (`xpo0001`). Do not reuse an id inside a skin.
- `name`: the English name. Short, plain, and distinct within the skin.
- `question`: one plain question the topic asks. This is what the rater answers.
- `poles`: the distinct positions on this topic. **1 pole** (a single stance) or
  **2 poles** (a pair) or **3 poles** (a triangle) or **4 poles** (a diamond).
  Two crossed yes/no questions are a switchbox (see `widget` below), not a
  4-pole topic. Each pole has a `key` (short, lowercase, hyphenated, stable)
  and a `label` (English, with a short parenthetical gloss). Pole keys are
  used in ratings (§4), so keep them stable.
- `hovertip`: the short text shown when a user hovers the topic. `issue` restates the
  question; `poles` gives one plain sentence per pole (`label` + `text`). Keep each
  pole text to one sentence.
- `glyph`: an SVG path string (a small icon for the topic). Keep it simple — a few
  strokes, not a detailed drawing. `glyphLabel` names it in plain words.
- `risk`: `true` only if the topic needs a risk/safety note; otherwise `false`.
- `widget`: the control for this topic, from the app's canonical registry (the
  `widget` values in live skins). `"monopole-slider"` for 1 pole; `"triangle"`
  for 3 poles; `"diamond"` for 4 poles; the radar family (`star-radar`,
  `hexad-radar`, and so on) for 5 or more. For 2 poles, choose by what the pair
  is: `"trilinear-line"` when the positions are ends of one dimension (one
  lean from end to end), `"linear-sliders"` when they are two independent
  stances. Where the positions are really ends of one dimension, the line
  wins — coherence over sympathy. Two crossed yes/no questions use
  `"xy-switchbox"`. There is no `"slider"` widget: never use that value.
- `source`: a pointer into your research document (§3), e.g. `RESEARCH.md §3.1.1`.
  Every topic must cite the research section that backs it.
- `communities`: 0–4 links where people discuss this topic (network, name, url).
  Real links only; omit the field if you have none.
- `archetype`: the id of the archetype that best embodies this topic, or `null`.
- `research`: the per-pole research object, keyed by pole key (§2.6). **Required.**
  This is the research the app and the Scribe actually read. The research document
  (§3) is its human-readable companion; the two carry the same items and must agree.

### 2.4 Samples and archetypes

`samples` is an **object keyed by sample id** (not an array). Archetypes live in the
same object, with `"kind": "archetype"`. There is no separate `archetypes` key.

```json
"samples": {
  "pol-democrat": {
    "name": "Democratic Party platform",
    "kind": "archetype",
    "count": 110,
    "about": "One or two plain sentences: who/what this is, and what it stands for.",
    "links": [{"label": "Democratic National Committee", "url": "https://democrats.org"}],
    "skin": "poliscapades",
    "stack": "Democratic Party platform",
    "stackKey": "pol-democrat",
    "date": "2024",
    "emblem": "images/emblems/pol-democrat.svg",
    "payload": {
      "app": "sexcapades",
      "version": 16,
      "noFlash": true,
      "profileName": "Democratic Party platform",
      "archetype": "Democratic Party platform",
      "aboutMe": "One or two plain sentences (the profile's own voice).",
      "skin": "poliscapades",
      "ratings": { ... (§4) ... }
    }
  }
}
```

Field notes:

- `kind`: `"archetype"` for an archetype (a named ideal type), `"sample"` for a concrete
  example profile. **A skin needs archetypes.** Build **eight archetypes** spanning
  the domain's positions, counter-wing explicitly included and sign-deep in the
  numbers (§7.2), plus samples as useful.
- `count`: the number of topics this profile rates (it must match the size of
  `payload.ratings`).
- `about` / `aboutMe`: plain prose, no jargon. `about` describes the profile;
  `aboutMe` is in its own voice.
- `emblem`: the path to the emblem SVG, `images/emblems/<sample-id>.svg`. **Always make
  an emblem for every new sample and every new archetype.** The emblem is a simple SVG
  (a glyph, not a portrait). Deliver the SVG file alongside the skin JSON.
- `payload.ratings`: the ratings (§4). This is the core data.
- `links`: 0–3 real links (the profile's home, a source, a community). Omit if none.
- `date`: the year the profile's positions are as of (e.g. `"2024"`). Use a year.

### 2.5 Scribe and Scene Setter prompt templates

`scribed` and `sceneSetter` each carry a `prompt` object with `opening`, `rules`, `rigor`.

```json
"scribe": {
  "genre": "discussion",
  "output": "discussion",
  "explicitness": "none",
  "panel": "discussion",
  "prompt": {
    "opening": "Write an informed discussion between the stances recorded on this map.",
    "rules": [
      "Explore the philosophical principles, practical rationale, trade-offs, and implications of each stance in depth, without introducing unlisted topics.",
      "Attribution is essential: always state clearly who holds which position and with what conviction."
    ],
    "rigor": "At maximum depth, length, and rigor, write at dissertation-defense standard: state each position precisely, raise the strongest objections to each, answer them, and defend the conclusion against a skeptical examiner."
  },
  "phases": []
}
```

- `genre` / `output`: `"discussion"` for a stance/belief skin (politics, philosophy,
  faith, science); `"story"` for an activity/embodied skin (the Scribe then writes a
  story, not a discussion). Match the genre to the domain.
- `opening`: one sentence telling the model what to write. Keep it to the skin's mode.
- `rules`: 3–6 rules. They must include: explore principles/rationale/trade-offs in
  depth; do not introduce unlisted topics; attribute every position to its holder with
  conviction; do not flatten or invert a holder's affirmed stance.
- `rigor`: the depth knob (a sentence describing the standard, e.g. dissertation-defense
  at maximum). The app's Depth slider scales it.
- `sceneSetter`: same shape. Its `opening` should say what a scene is for this skin
  (a guided prompt / a setting for the map's topics).

Do not write the Scribe's output yourself. You are writing the *template* the app
composes into a prompt. The Scribe is indaba (§5).

### 2.6 The per-topic `research` object (the separated reasons)

Every topic carries a `research` object, keyed by **pole key**. Each pole's entry
has four fields:

| Field | What it is |
|---|---|
| `reasons` | The pole's reasons as one string: the individual reasons joined by `"; "`, ending with a full stop. |
| `statistic` | The pole's statistic — the number, its source name, and its year — or exactly `No reliable statistic found.` |
| `move` | One sentence: what would move a holder of this pole. |
| `reasonList` | The same reasons as separate items: `{"id": "R:<topic-id>:<pole-key>#<n>", "text": "<the reason>", "source": "research"}`, numbered from 1 in order. |

**Author the reasons as separate items from the start.** Do not write a flowing
paragraph of reasons and chop it up afterwards. For each pole, write as many
reasons as the position genuinely has — at least 2, typically 3–5, and more when
the position makes more distinct claims; there is **no fixed maximum**. Each one
is a single claim, steelmanned in its holders' own terms, that reads correctly
on its own — because the app and the Scribe use the items separately, not only as a
paragraph. And never pad: every reason must be a distinct claim a holder would
actually make. Do not split one claim in two, and do not invent filler, to reach
a number. The `reasons` string and the `reasonList` are two renderings of those
same items, produced in one act of authoring: the string is the items joined by
`"; "`, the list is the items one by one. They must agree exactly — same items,
same order, same words (the string's joining punctuation and final full stop aside).
The research document's §3.3 carries the same items again; all three renderings agree.

**What never becomes a reason.** A reason is a claim a holder of the pole would
actually make. Statistics are not reasons (they live in `statistic`). Definitions
are not reasons (they live in the hovertip and the research document). Commentary
about the topic — including the topic's own description or hovertip text — is not a
reason. When a later rework documents material of those kinds that it kept out of a
list, it records it as an **excluded span**: the text kept verbatim where it belongs,
named in the rework record as deliberately not a reason.

**Reason ids and later rework (the F1 rule).** Each reason's id
(`R:<topic-id>:<pole-key>#<n>`) is its address. While a skin is still unshipped, a
rework may subdivide, merge, or exclude reasons, and ids may shift; the rework must
then leave **tombstones** — a record of each superseded (id, text) pair — so the
lineage of every reason can be traced. Once a reasonList has **shipped** (merged and
deployed), its ids are frozen: never reassign an id to a different reason, and never
reuse a retired id.

---

## 3. The FULL research (what it must contain)

Deliver one research document per skin, named `<prefix>-research.md`
(e.g. `polis-research.md`), alongside the skin JSON. This is the research the Scribe
draws on. It must be **grounded** — real reasons and real numbers, not invented ones.

A skin's research often runs roughly **13–18 KB of text** (about 4,000 tokens), but
size is not the target — **complete coverage is**. Cover every topic and every pole
properly, even when that makes the document much larger; a complete document that
runs long is right, and a short one that skips poles is wrong. Size is only a smell:
if the document is large because §3.2 or §3.4 is padded, trim the padding — never
the coverage.

The research document must contain, in order:

### 3.1 Domain framing (short — one section)
- What the domain is, in plain words.
- What the skin's meter word means here (what is being measured).
- What counts as a position in this domain, and what does not.
- The skin's stance: what perspective the skin takes (every skin has one; name it).

### 3.2 Topic rationale (one short paragraph per topic, grouped by category)
For **every** topic in the skin, one short paragraph that says:
- Why this topic is on the map (what it captures that nothing else does).
- What the poles mean (one plain sentence per pole).
- The section reference the topic's `source` field points to (so topic and research
  line up exactly).

### 3.3 Reasons and statistics backing each position (the load-bearing part)

**Research each pole first.** Ask separately for each pole, “Why might someone choose or value this position?” Look for distinct motivations, including less common ones. Put each reason under the pole it explains. When the same value leads people toward different poles, explain each connection in its own holder’s terms.

**Use an optional “Whole topic” list** for a reason that explains why the question matters or the mood, concern or expectation someone brings to it, without favoring a particular pole. Record it once. Do not count it as coverage for any pole or assume everyone shares it. If the speaker’s perspective is unclear, flag it for review.

Illustrative example for character voices (invented to show placement only)

- **Perform them** — “Changing my voice helps me find the words my character would use.”
- **Hear them** — “I can follow which character is speaking when several of them are arguing.”
- **Whole topic** — “I come to the table hoping we can be silly together without anyone feeling judged.”

Keep searching while sources reveal distinct motivations. Retain up to 32 reasons across the topic, including its poles and any shared entries. There is no quota. Document evidence gaps and flag overflow for review.

For **every** topic, for **each pole** on it, list:
- **Reasons:** distinct, grounded reasons someone holds this position (the argument, in its
  holders' terms — steelmanned, not caricatured) — as many as the position
  genuinely has: at least 2, typically 3–5, more when there are more distinct
  claims, and **no fixed maximum**. **Write each reason as its own
  separate claim from the start** — one claim per reason, readable on its own. These
  same items, in the same words, are the topic's `reasonList` in the skin file, and
  the `reasons` string is their joined rendering (§2.6). Do not write a paragraph
  and split it later, do not bundle two claims into one reason, and never pad —
  no split claims and no filler added to reach a count.
- **Statistics:** any real numbers that back it (polls, studies, counts, rates).
  Give the number **and** where it came from (source name + year). **Verify every
  statistic against its named source while you write** — the number in the source
  must be the number you write, for the population and the year you claim. If you
  have no reliable statistic for a pole, say so plainly
  (`No reliable statistic found.`) — do **not** invent a number. An invented
  statistic is worse than none. You may use that marker only after **two distinct
  searches** for a statistic have failed; record the searches you tried (in §3.5 or
  §3.6), so a checker can see the marker was earned, not assumed.
- **What would move a holder:** one sentence on what evidence or argument could move
  someone holding this position (this is what lets an indaba work).

**Authoring pitfalls — the ways reasons go wrong at creation.** Each of these was
found, at scale, in real skins. Write so a checker never finds them in yours:

- *A semicolon doing a colon's job.* Semicolons join your separate reasons; they do
  not glue two halves of one item together. If the text after a semicolon merely
  explains or renames the text before it, you have written one item in two pieces —
  write it as one reason, or as two real claims.
- *Padding with the topic's own words.* A reason that restates the topic's
  description, question, or hovertip text is not a reason — it is the topic
  describing itself. Reasons say *why* a holder holds the pole, never what the
  topic is.
- *Two claims bundled with ", and".* If a reason contains two claims joined by
  ", and", it is two reasons. Separate them at creation, not in a later rework.
- *Padding to a count.* There is no target number of reasons per pole. A claim
  split in two, or filler that adds no distinct claim, is padding — a checker
  fails it. Write the claims the position has, and stop.
- *Template reasons.* Reasons generated from a pattern instead of written for the
  pole are placeholders, not research. In one skin (Fores) all 343 poles carried
  synthetic template reasons, and every one had to be authored from scratch. If a
  reason could be pasted onto any other pole unchanged, it is a template — rewrite
  it for this pole.
- *A statistic that does not match its source.* A number with a real source's name
  attached is still invented if the source does not say it. Verify (above); do not
  decorate.

This is the part the Scribe uses. Without it, the Scribe can only list positions.
With it, the Scribe can list the *backing* — the reasons and the numbers — which is
what lets a group talk toward consensus.

### 3.4 Archetype research (one short section per archetype)
For **every** archetype, one short section that says:
- Who/what it is, and what it stands for.
- Why it holds the positions it does (the reasons, tied to §3.3).
- What it is receptive to (which other positions it can hear, and why) and what it
  is closed to (and why). This is the receptivity story, in words.
- Its emblem (the SVG file name).

### 3.5 Gap analysis (one short section)
- Which positions in the domain have **no** archetype embodying them (the gaps).
- Which topics, if any, are thin (only one pole well-covered) and what would fill them.
- What you deliberately left out, and why.

### 3.6 Sources
- Every statistic's source (name + year + where to find it).
- Every reason's grounding (the text, author, or tradition it comes from).
- Do not cite a source you did not actually draw on.

**Sizing:** §3.3 is the bulk. §3.1 and §3.5 are short. Let the size follow the
coverage: a skin with many topics and poles will run well over 25 KB, and that is
fine. Trim only padding (§3.2 and §3.4 support; §3.3 carries) — never coverage.

---

## 4. THE RATING GUIDE (read this before rating anything)

This is the contract between your ratings and the scoring engine. Get it wrong and
the archetypes will not behave correctly — in the engine, or in the Scribe.

### 4.1 What to rate, and what is derived — the split

**You rate (inputs):**
- **Advocacy, per pole.** For each topic, for each pole, a number for how strongly
  this profile advocates / stands for that pole.
- **Openness, per topic.** For stance/belief topics, a number (0–100) for how open
  this profile is to the topic at all — how willing it is to hear other positions
  on it.

**You do NOT rate (derived — the engine computes these):**
- **Receptivity.** Derived as `round-half-even(openness × advocacy)`, computed with
  **exact fractions** (`fractions.Fraction` or equivalent), **never** float `round()`.
  Float multiplication breaks round-half-even (e.g. 0.35 × 90 = 31.499999999999996 in
  binary, so float `round()` gives 31 where the exact 31.5 rounds to 32). If you must
  include receptivity values in the JSON, compute them with exact fractions. Do not
  hand-compute them, and do not rate receptivity directly — it is not an input.
- **Intensity.** Derived as the **signed largest-|value| pole** — the strongest pole,
  carrying its sign. Do not set intensity directly. It is computed from the poles.

### 4.2 Scale and sign

- Advocacy per pole: a number. **Positive means for / into it; negative means
  against / averse to it.** Negative numbers are the convention, not a bug.
  Aversion lives **only** on the intensity number's sign — do not encode aversion
  anywhere else.
- Openness: 0–100 (a percentage).
- The rating scale is **-100 to +100**. Use the full range honestly: 80–100 is a
  central/strong stance, 56–79 strong support, 36–55 lighter, 0–35 optional
  curiosity. For a pole the profile rejects, use a negative number of matching
  magnitude.
- **Direction is never contracted.** Do not flip, fold, or normalize the sign of a
  rating. A negative stays negative. The engine's scoring depends on the sign.
- **Coherence over sympathy.** Rate what the profile actually holds, even if it is
  unpopular or unsympathetic. Do not soften a position to make it agreeable.

### 4.3 The rating file format

Ratings live in each sample/archetype's `payload.ratings`, keyed by topic id. For a
stance topic with poles, the format is:

```json
"ratings": {
  "xpo0001": {
    "advocacy": {
      "the-state-command-redistribution": 55,
      "the-market-capital-price-discovery": 10,
      "the-commons-civil-society-mutual-aid": 40,
      "intensity": 55
    },
    "receptivity": {
      "the-state-command-redistribution": 22,
      "the-market-capital-price-discovery": 4,
      "the-commons-civil-society-mutual-aid": 16,
      "intensity": 22
    }
  }
}
```

- `advocacy`: one entry per pole key, plus `intensity` (the signed largest-|value|
  pole — here 55, the largest advocacy pole).
- `receptivity`: one entry per pole key, plus `intensity`. These are the **derived**
  values (openness × advocacy, exact fractions, round-half-even). In this example
  openness is 40, so receptivity is 40% of advocacy (55→22, 10→4, 40→16).
- For an activity/sensation topic (no advocacy/receptivity split), the rating is a
  single per-pole set with an `intensity` (the same signed-largest-pole rule). Use
  the advocacy shape above when the skin is a stance skin; use the single-shape
  when the skin is an activity skin. Do not mix the two shapes inside one skin.
- **Every archetype and every sample gets ratings on every topic in the skin.**
  There are no unrated topics for an archetype/sample. If a profile genuinely has
  no stance on a topic, rate it 0 (no stake) — do not leave it out.

### 4.4 Standing rules for rating (do not break these)

- **Archetypes AND samples ALWAYS get ratings on new/merged topics.** When you add a
  topic, rate every archetype and every sample on it. No exceptions.
- **Always make emblems for any new samples/archetypes** (§2.4). A profile without an
  emblem is incomplete.
- **Meter words need NOT be unique per skin.** Do not invent a new meter word just to
  be different; use the word that fits the domain.
- **Pole topics count in the pair aggregate and are visible to match lists in every
  mode.** Rate pole topics with the same care as any other topic; they are not
  second-class.
- **Surgical updates preserve every existing pole value exactly.** When you change
  one thing, do not re-derive or re-round the rest. (For a fresh skin this means:
  once you have written a rating, do not casually change it — change it only with
  a reason, and record the reason.)
- **Count = len(ratings).** The number of ratings a profile has is the count of
  topics it rates. Keep `count` (§2.4) equal to it.

---

## 5. Scribe-usability (how the research feeds the Scribe)

The Scribe is **indaba** — a meeting to talk and reach consensus — not a debate and
not a dialectic. Do not use those words for it. The Scribe's job is to bring N
profiles together, show each position, name where they meet and where they part, and
pose the open question (what would it take for this group to reach consensus?).

For the Scribe to do that, your skin must give it:

1. **Positions** — the ratings (§4). Without ratings, there is nothing to discuss.
2. **Reasons and statistics backing each position** — §3.3. Without these, the Scribe
   can only list positions. With these, it can list the backing, which is what makes
   the indaba real. **This is the load-bearing requirement.**
3. **Receptivity, in words** — §3.4 (what each archetype is open to, and why). The
   Scribe orders topics by receptivity; your research must say, in words, what each
   archetype can hear and what it cannot.
4. **A Scribe prompt template** — §2.5. Its rules must tell the model to: explore
   principles/rationale/trade-offs in depth; attribute every position to its holder
   with conviction; list the reasons and statistics backing each position (do not
   just list the positions); name the meeting points and the gaps; and close with
   the open question. **Do not** tell it to crown a winner, to hold a debate, or to
   use dialectic. The goal is consensus, not victory.

The Scribe has four operations (Cross/Communion, Straight/Common ground,
Minus/Dialectic-Polylectic, Full arc). You do not implement these. You provide the
research so all four can use it. All four take the same input (topic label +
conviction % + the profile's short receipt), so all four need the reasons/statistics
to come from your research — the per-topic `research` objects embedded in the skin
(§2.6), which carry the same items as the research document (§3.3). They cannot
invent them.

---

## 6. Deliverables (what to produce, and where)

Deliver into the skins repo (capades-skins). Do **not** deliver into the main app repo
unless asked.

| File | Location | What it is |
|---|---|---|
| `<prefix>capades.json` | repo root | The skin file (§2). |
| `<prefix>-research.md` | repo root | The full research (§3). |
| `images/emblems/<sample-id>.svg` | (alongside, per §2.4) | One emblem SVG per sample/archetype. Simple glyph, not a portrait. |

Naming: `<prefix>` is lowercase, matches the skin id and the subdomain
(e.g. `polis`, `chem`, `dance`). Keep filenames exactly as shown — no dates, no
version suffixes in the filename.

**Do not** deliver the skin into the app repo, and do **not** edit the app's files.
Your job is the skin + the research. Integration (loading it into the app) is a
separate step, done by the project owner.

---

## 7. Validation checklist (check every box before you deliver)

- [ ] Each pole was researched separately. Any whole-topic reasons explain a shared context or mood and appear only once. Ambiguous cases are flagged for review.

- [ ] I did **not** open, read, or copy from any existing skin file or research doc.
  (Clean-room, §0.)
- [ ] The skin JSON parses as valid JSON, and has only the top-level keys in §2.1.
- [ ] Every topic has `id`, `name`, `question`, `poles`, `widget`, `risk`,
  `research`, and a `source` pointing at §3.
- [ ] Every topic's `research` object (§2.6) has an entry for every pole, and each
  entry's `reasons` string and `reasonList` agree exactly — same items, same order,
  same words.
- [ ] Every reason is a single standalone claim a holder would make — no statistic,
  definition, topic description, or template text is sitting in the reasons
  (§2.6, §3.3).
- [ ] Every statistic was verified against its named source (number, population,
  year), and every `No reliable statistic found.` is backed by two recorded failed
  searches.
- [ ] Every topic's pole count follows its question and the `widget` matches it
  (slider/triangle/switchbox, or same-kind radar of 5–10 poles; §7.1).
- [ ] Every archetype and every sample has ratings on **every** topic (§4.4).
- [ ] No rating sets `receptivity` or `intensity` by hand — both are derived (§4.1),
  and any receptivity values present were computed with exact fractions, never float.
- [ ] No negative sign was flipped, folded, or normalized (§4.2).
- [ ] Every sample/archetype has an emblem SVG (§2.4).
- [ ] The research document covers **every** topic (§3.2) and gives reasons +
  statistics (or an explicit "No reliable statistic found.") for **every** pole (§3.3).
- [ ] No statistic is invented. Every number has a source (§3.6).
- [ ] The research covers every topic and pole completely. Its size follows from
  that coverage; I trimmed padding, not coverage.
- [ ] The Scribe prompt template (§2.5) asks for reasons/statistics, attribution,
  meeting points, gaps, and the open question — and does **not** ask for a debate,
  a dialectic, or a winner.
- [ ] Filenames are exactly `<prefix>capades.json` and `<prefix>-research.md`.

If a box is unchecked, fix it before delivering. Do not deliver a skin with an
unchecked box and a note saying you will fix it later.


### 7.1 Pre-flight: appropriateness and conglomeration (amendment, 2026-12-17)

*Added 2026-12-17 from two audits of the existing skins: the appropriateness
scans (26 skins, 556 of 1,880 topics flagged — topic shape not fitting its
question) and the conglomeration/expression-loss audit (238 multi-pole and
identity topics, 99 flagged). New skins must not be born with these defects.
Run this checklist over every topic before delivery; it is part of §7.*

- [ ] **One question, one kind.** Every pole on a topic is the same kind of
  thing — all roles, all appetites/activities, all dynamics, all beliefs,
  all practices, all sensations. A radar mixing kinds (role + appetite +
  dynamic + identity) is a defect: split it or redesign it. Bad example:
  "BDSM archetypes" (Sovereign and Daddy/Mommy are roles, Sadist and
  Masochist appetites, Brat a dynamic, Switch fluidity itself — ten poles,
  four kinds). Sound example: Dietary Identity (Carnivore…Fruitarian —
  one kind, dietary pattern, each pole asking how strongly it fits).
  A clean 2×2 quadrant or competing answers to one question is sound, not
  mixed.
- [ ] **Identity falls out of ratings; it is never self-declared.** Do not
  author a rated topic asking which archetype/type/label the rater claims
  ("which branch are you", "which tradition", "player style"). Archetypes
  are discovered by comparing a person's ratings on concrete topics against
  archetype profiles. Identity and home-branch labels belong in unrated
  profile fields. Topics *about* archetypes (how they are used) are fine;
  topics asking the rater to pick one are not.
- [ ] **No conglomerate double-counting.** If finer topics already cover an
  umbrella topic's poles, the umbrella either does not exist or is unscored
  (headline/priority only) — otherwise one appetite is counted two or
  three layers deep in matching. Drop meta/combo poles that double-count
  their neighbours ("Pluralism", "Portfolio", "Both", "Hybrid"). Priority
  radars (how much each area matters) are genuine expression: keep them,
  exclude them from scoring, and say so.
- [ ] **Expression-loss check before any merge or lump.** Before combining
  topics or poles, name in the research (§3.5) what finer expression dies.
  Fine-grained specifics do not cover the abstraction: forty impact topics
  by implement and site still leave "pain as such — sting vs thud, how
  much" homeless. Abstract appetite needs its own home even when the
  implements are fine-grained. Conversely, a conglomerate may be carrying
  expression finer topics never picked up — do not retire or merge it
  until gap topics or profile fields carry that expression.
- [ ] **Shape fits the question (appropriateness).** For each topic check:
  forced axis vs independent sliders (compatible positions must both be
  affirmable — if a holder can honestly rate two poles high, they are not
  opposite ends of one axis); missing middle or missing other side (the
  honest "neither / both / a third answer" must have a home); two
  questions in one topic (split); false spectrum (poles that are not
  points on one dimension); scope-partitioned poles (poles partitioning
  different scopes so most holders hold both). Pole count follows the
  question: radars run 5–10 poles where the domain genuinely has that many
  same-kind answers (heptad/octad/nonad/decad); never force a topic into
  2–4 poles, and never pad poles to fill a widget.
- [ ] **Additions are where failures concentrate.** In the Nous pilot the
  core topics flagged at 15% and later additions at 67%. Audit topics
  added after the core spine harder than the spine itself, and re-run this
  checklist whenever topics are added to an existing skin.
- [ ] **Reasons are research-grounded per pole.** Holder-voice, steelmanned,
  one standalone claim each (§3.3). Statistics are verified or explicitly
  absent; a disclosed proxy statistic is allowed only when honestly
  labelled as a proxy with its real population — never an undisclosed
  proxy, a wrong denominator, or a figure for the opposite pole. Reasons
  are matched to a person in conversation and may be tagged influential by
  the person; author them so a facilitator can recognise them in speech.
- [ ] **Later changes obey migration law.** If this skin is later revised:
  archive-not-average (a changed-meaning rating is archived verbatim and
  the topic starts clean; never average two ratings into a new one);
  additive poles keep existing ratings with new poles at no position;
  splits archive the parent and children start unrated; merges never
  average. A missing rating means "no position", never neutral, and
  ratings are never extended by inference.

### 7.2 Lessons from the 2026-12-20 whole-cloth reviews (amendment, owner-ruled)

*Seven whole-cloth proposals were independently reviewed on 2026-12-20.
Every domain earned its place; none was acceptable as delivered, for the
same structural reasons. The owner ruled the calls below the same day.
They are part of this guide now — build to them from the start, not as
fixes after review.*

- [ ] **Counter-poles where a rival position is genuinely held.** A signed
  monopole registers aversion, but aversion is not a position. Where the
  other side is a named stance real holders defend — solitude against
  company, mercy against consistency, contentment against striving,
  support-first against challenge — it gets its own pole with its own
  researched reasons, or the packet steelmans one side and improvises
  the other. A monopole is for the case where the other side is bare
  negation nobody holds. Test: if your own cast rates a monopole
  strongly negative, the counter-position exists — pole it. Antonym
  pairs split into two monopoles double-count one axis as two
  endorsements; ends of one dimension belong on one line.
- [ ] **Missing wings are in scope; the count is not a template.** Do not
  sanitize the domain to its respectable centre: chance and dark play,
  the non-striver, lifespan beyond the week, touch/money/caregiving
  between friends — the wing you scoped out is usually where the real
  disagreement lives. Topic count follows coverage and may grow past
  any round number. Exactly-40-topics, 36-monopole, six-archetype
  packages read as template output because they are.
- [ ] **Eight archetypes, counter-wing embodied, sign-deep.** Opposition
  must show in the numbers, not only in prose: a cast that disagrees
  about emphasis but almost never about direction (a few percent
  negative placements, every profile mean strongly positive) fails
  coherence-over-sympathy by construction. No single archetype carries
  the whole counter-wing alone, and an archetype described as resistant
  must actually rate against things.
- [ ] **Reasons are holder voice gathered from sources.** A reason is
  what holders say, in their terms, tied to a source that says it —
  passage-level locator, not a theme paraphrase. Editorial inference in
  a possible holder's voice is a hypothesis, and must be labelled as a
  design proposal in the data if it ships at all. Watch the
  **technique-inversion trap**: a source saying what a practitioner
  should do (a guideline, a manual, a technique) does not say why a
  client, player, or believer wants it. Inverting technique into motive
  without holder-side evidence is invention wearing a citation.
- [ ] **Searches must discover, not confirm.** A search log whose queries
  embed the finished reason text proves nothing except that the author
  could find their own sentence. Search the synonyms holders actually
  use, the harms/dislike angle, the counter-position's own vocabulary,
  and record how each source was actually found. A no-statistic marker
  is only as good as the searches behind it. Reasons sitting at the
  two-per-pole floor, single-source, across a whole skin are a flag:
  deepen thin poles from real sources or flag them thin — never pad.
- [ ] **The meter names what is actually rated**, in the domain's own
  terms. Generic preference/importance/appeal only where that is
  truthfully the thing rated. If the rating is welcome for a move
  today, conviction held, stake risked — the meter says so.
- [ ] **Context statistics stay out of pole slots.** A number about the
  domain generally, sitting in one pole's `statistic` slot, reads as
  evidence for that pole and endorses one side of a pair. The slot
  holds a pole-specific verified statistic — number, source, year,
  population, with its caveats — or the honest no-statistic line.
  Context numbers live in the research as context. Disclosed, labelled
  proxies remain allowed; undisclosed ones never are.
- [ ] **Proposal strength must survive into the artifact.** Boundaries
  that live only in proposal prose do not exist for the app. Subtitle,
  scope, exclusions, adult scope, no-matching rules, and safety guards
  must be encoded where the machinery reads them — `about`, domain,
  templates, topic data — in the same strength the proposal promised.
  Where ratings could be misread as permission (receptivity read as
  standing consent to a technique, a relationship, an act), the consent
  semantics are encoded in the artifact: what a rating authorizes,
  what it never authorizes, ask-versus-do, and that a current
  instruction overrides a stored preference. A guard that does not
  travel with the data is not a guard.
- [ ] **Provenance is declared, whatever it is.** Seeded provenance —
  the author saw the registry, filenames, guide examples, or another
  skin's format before building — is admissible when declared and
  independently reviewed. Clean-room is reserved for re-research of
  existing skins, where contamination would fake independence. What is
  never admissible is an undeclared exposure or a clean-room claim the
  work does not support.
- [ ] **An author preflight is not independent review.** Checking your
  own package against the review criteria is good practice; naming the
  result `<skin>-academic-review.md` does not make it the independent
  review. Label self-checks as self-checks. The signed review record
  comes from someone who did not build the skin.
- [ ] **Arithmetic and statistics are verified, not asserted.**
  Recompute placements, counts, and derived values independently of
  your own validator; verify every statistic against its source
  (number, population, year, item) before delivery. Clean arithmetic
  does not rescue weak geometry or ungrounded reasons — but dirty
  arithmetic fails a skin that might otherwise pass.


## 8. Independent Research Scope and Domain Registry

The following registry is the authoritative mapping between skin identifiers and their intended subject domains.

| Skin identifier | Subject domain |
|---|---|
| Aesth | Aesthetics — taste and judgments of beauty |
| Bio | Life — evolution, genes, and what it is to be alive |
| Chem | Chemistry — the science of matter |
| Dance | Partner dance — leading, following, and the social floor |
| Dharma | Eastern religions — Dharmic and Taoic traditions |
| Discourse | Dialogue — rhetoric, argument, and public discussion |
| Experi | Experimental physics |
| Fast | Fasting — practice, physiology, and religious observance |
| Flex | The Flexcapades app itself — its features, flows, and growth |
| Fores | Abrahamic faiths |
| Lingua | Language — its rules, dialects, and relation to thought |
| Matter | Applied physics — materials and quantum technologies |
| Meta-Indaba | The Indaba itself — disagreement, consensus, and the practice of meeting |
| Nous | Consciousness — minds, selves, and novel beings |
| Philos | Philosophy — metaphysical worldviews and normative frameworks |
| Polis | Political economy, civic allocation, and governance |
| Praxi | Applied mathematics — modelling, computation, and value |
| Quanta | Theoretical physics |
| Quest | Tabletop roleplay — systems, stories, and tables |
| Sage | Artificial intelligence — the models themselves, their capabilities and judgment |
| Sex | Intimacy, eroticism, BDSM, and power exchange |
| Simul | Computational physics — the computer as a virtual laboratory |
| Tech | Technology and digital life — AI, privacy, and living with machines |
| Theori | Pure and theoretical mathematics |
| Voca | Work and vocation — career, calling, and the meaning of work |

Unless the project owner specifies a narrower scope, independent verification exercises shall encompass all domains listed in this registry.

Skin identifiers and subject descriptions are provided solely to establish research scope. They must not be interpreted as endorsements of existing taxonomies, archetypes, ratings, or conclusions.

Researchers must independently derive the intellectual structure of each domain without inspecting existing skin definitions or associated research.

## 9. Non-Destructive Delivery and Research Isolation

Independent research contributions must never overwrite existing skins, research documents, audits, or other researchers' contributions.

Each research exercise shall use a unique identifier and an isolated directory:

`independent-research/<provider>-<model>-<session-type>-<date>-<run-id>/`

Where authenticated GitHub access is available, contributions should be submitted through a dedicated branch and pull request rather than committed directly to the main branch.

Canonical deliverable filenames may be retained within the isolated directory.

Each contribution shall include:

- `PROVENANCE.md` — researcher identity, model, session type, date, prior exposure, and access limitations.
- `METHODOLOGY.md` — independent research and verification procedures.
- `INDEPENDENT-AUDIT.md` — findings, criticisms, and methodological recommendations.
- `VALIDATION.md` — mathematical, structural, and citation verification results.
- `skins/` — independently constructed skin definitions.
- `research/` — supporting domain research.
- `images/emblems/` — independently generated emblems.

If repository write access is unavailable, the researcher shall provide an equivalent repository-ready package.

## 10. Independence and Comparative Verification

Before beginning substantive work, each researcher must declare any prior knowledge, conversation context, repository exposure, or other potential contamination.

Independent researchers may access this guide and the authorized domain registry. Existing intellectual content and previous independent contributions must remain unexamined until the independent deliverables have been finalized.

Researchers shall evaluate the methodology critically rather than assume its correctness.

Disagreements, counterexamples, alternative taxonomies, mathematical concerns, and negative findings are legitimate and desirable research outcomes.

Once independent deliverables have been finalized and preserved, a separately authorized comparative phase may examine convergence and divergence between independently produced results and existing project materials.

---
*End of Guide 1.*
