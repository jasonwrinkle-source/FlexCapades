# Group F — Meta & systems: taxonomy-first analysis

**Skins:** Flex (flexcapades.json), Sage (sagecapades.json), Aesth (aesthcapades.json), Tech (techcapades.json).
**Analyst:** Group F worker. **Date:** 2026-12-03. **Sources (fresh on origin/main ~10:00 CST):**
`scratch/taxonomy-first/production-inventory.json`; production JSONs in `capades-skins/` root;
`independent-research/grokelle-2026-12-01-run01/comparison/{flex,sage,aesth,tech}-{comparison,synthesis}.md`;
`CONSOLIDATED-REPORT.md`, `MANIFEST.md`; frozen independent JSONs in `run01/skins/`.
**Read-only:** nothing in any repo was written. Only this file was created.

## Verification (all four skins)

- **Counts verified against the JSONs (match the inventory file exactly):** Flex 32 topics / 8 samples;
  Sage 54 / 16; Aesth 50 / 9; Tech 40 / 8. No `parentTopics` in any of the four (all categories flat or
  subcategorised with topics inside subcategories).
- **Both repos byte-identical for all four skins** (md5): Flex `11413e70…`, Sage `b1b3e635…`,
  Aesth `f5dad6c2…`, Tech `02f50569…` — `capades-skins/<skin>.json` =
  `FlexCapades/app/data/skins/<skin>.json`. No content drift. (Only `questcapades.json` differs, formatting only.)
- **No inventory layer file exists for any Group F skin.** `comparison/inventory/` holds files for other
  skins only (bio, chem, discourse, fores, matter, nous, philos, polis, quanta, theori). Nothing to build on;
  all four inventory layers must be built from scratch.
- **Freeze SHAs (MANIFEST.md):** Flex `fbc2d1b` (NOT blind — owner order); Sage `1720a95` (not fully blind —
  Flex-doc wording); Aesth `da15f36` (blind); Tech `da15f36` + later `810c450` (tie rule) (blind).
  Post-freeze production work (notably Item 55 churn `92d03bc`, 2026-12-02) is **not** measured by the
  comparisons — where it already satisfies a recommendation it is recorded under ALREADY IMPLEMENTED.
- **Layer decisions (owner, Dec 2 — the authority):** (a) both layers for every skin; (b) Nous Levin-centred +
  mainstream, 28 dropped topics restored (Nous only, not this group); (c) Flex + Meta-Indaba remain skins;
  (d) Sex gets a physical-positions preference layer (not this group). Anything beyond or against these
  needs the owner's ruling.
- **Inventory-file precedent** (from `nous-inventory.json` + notes): a separate file, skin id
  `<skin>-inventory`, meter `interest`, all topics `type: "single"` (plain affinity, negative = aversion),
  topic IDs from `<prefix>5001` and category IDs from `<prefix>c51` so they cannot collide with stance-map
  IDs; no `defaultLayout`, no community links, no glyphs yet. Final IDs are the owner's / wiring decision.
  **Schema gap shared by Sage + Tech:** no snapshot-date field exists anywhere (Consolidated Report
  finding 6); both syntheses ask for one. That is a schema change — see NEEDS OWNER RULING.
- **Migration, generally (applies to every MISSING block below):** new topics take the skin prefix + next
  free number (Flex `xfl0033+`, Sage `xsa0055+`, Aesth `xae0051+`, Tech `xte0041+`). Adding topics breaks no
  ID and no saved profile — saved profiles simply have no rating for the new topic. But every sample's
  `count` must be bumped and ratings for new topics filled, which is archetype work (review suspended).
  Deleting or merging a topic is the dangerous direction: every sample rating keyed to it must be removed
  or re-pointed first (house rule AGENTS.md #2) — hence all deletions/merges sit under NEEDS OWNER RULING.
- **Geometry, generally:** the independent JSONs use only slider (2-pole), triangle (3) and switchbox (4)
  because the creation guide limited them. Those two-pole "sliders" rate each pole independently and are
  **not** a geometry decision. At authoring, per the house rule (line/switchbox beats two independent
  sliders where poles are ends of one dimension): 2-pole stance questions → `trilinear-line` (middle a real
  position) or `xy-switchbox` where two crossed yes/no questions; 3-position questions → `triangle`;
  4-position → `diamond`. Geometry is therefore a build-time decision per topic, not something read off run01.
- **Neutrality, generally:** independent topics are question-framed and mostly neutral; production topics
  carry the owner's voice (Flex), evaluative parentheticals (Sage diamonds), flattering poles (Aesth) and
  one loaded question (Tech). Rewording is flagged per skin below.
- **Archetypes are out of scope** (review suspended). Synthesis recommendations about archetypes
  (institution/role sets, dropping The Lawgiver, product samples) are recorded, not acted on.

---

## 1. Flexcapades (flexcapades.json) — 32 topics, 8 samples

### Production

- **32 topics / 7 categories**, all `trilinear-line` (28) or `triangle` (4). Meter `stake`.
  Rating 5 (xfl0001 Where you rate, xfl0002 Leaning and appetite, xfl0003 The cross slider,
  xfl0004 Intensity, xfl0030 Branch ratings and limits); Comparing 4 (xfl0005 The pair views,
  xfl0006 Groups of three or more, xfl0007 Shared appetite, xfl0008 What Minus is for);
  Planning the night 5 (xfl0009 The hot list, xfl0010 Scene Setter, xfl0011 Heat, xfl0012 Scribe,
  xfl0031 Scene Sentinel); Keeping it 4 (xfl0013 Profiles, xfl0014 Palimpsest, xfl0015 Roster packs,
  xfl0016 Sync cards); Guarding it 3 (xfl0017 The veil, xfl0018 Privacy, xfl0019 Analytics);
  Learning it 4 (xfl0020 The gate, xfl0021 The quickstart, xfl0022 The guide, xfl0032 Sample archetypes);
  Shaping it 7 (xfl0023 Roster hosting, xfl0024 The guide's version, xfl0025 The DJ view,
  xfl0026 Eastern stacks, xfl0027 The civilizational octad, xfl0028 Who sees what, xfl0029 The next skin).
- **8 samples, all `kind: "archetype"`, count 32 each:** The Lawgiver, The Witness, The Builder,
  The Tester, The Munch Regular, The Lurker, The Open Book, The Minus-First Indaba Convenor.
  (Comparison counted 7 — the Convenor is the 8th; see ALREADY IMPLEMENTED.)
- **Voice:** first-person / owner-voice poles throughout, e.g. What Minus is for (xfl0008) pole
  "I don't open Minus". Seven one-word names: Intensity (xfl0004), Heat (xfl0011), Scribe (xfl0012),
  Profiles (xfl0013), Palimpsest (xfl0014), Privacy (xfl0018), Analytics (xfl0019).

### MISSING (run01 proposes 46 design-question topics, flx0001–flx0046, in 7 blocks — provenance: run01)

Production asks "do you use this feature?"; run01 asks "how should the product behave?". Overlap by
name is ~zero; the genuinely new stance content is nearly the whole 46. New IDs would be `xfl0033+`.

- **First run and onboarding (6):** List or Map First? (flx0001); How Long Is the First Pass? (flx0002);
  Hide Power Tools Until Earned? (flx0003); Which Topics Come First? (flx0004); Celebrate Milestones?
  (flx0005); Accounts or No Accounts? (flx0006).
- **Rating and measurement (7):** Fine Slider or Few Steps? (flx0007); One Score or Two? (flx0008);
  More Than Two Sides? (flx0009); Types or Dimensions? (flx0010); Should Results Flatter? (flx0011);
  Import From Other Tests? (flx0012); How Should a Hard Limit Work? (flx0013).
- **Comparison and matching (6):** Show Only Shared Yeses? (flx0014); Give a Compatibility Score?
  (flx0015); Similar or Complementary? (flx0016); One Group Profile or Many Voices? (flx0017);
  Whose Limit Governs a Pair? (flx0018); Point Users to Outside Communities? (flx0019).
- **AI-written output (6):** Should the App Write With AI? (flx0020); Your Own Key or a Hosted Service?
  (flx0021); How Explicit by Default? (flx0022); Label AI-Written Text? (flx0023);
  Should AI Draft Scene Negotiations? (flx0024); AI-Built App? (flx0025).
- **Privacy and data (7):** Device Only or Cloud Sync? (flx0026); Count Visits Without an Opt-Out?
  (flx0027); Data Inside Shared Images? (flx0028); Is Sexual Data Special? (flx0029);
  Hide by Default When Sharing? (flx0030); Ask Users for Research Data? (flx0031);
  One-Tap Delete Everything? (flx0032).
- **Adult content, safety and care (6):** How Strong Should the Age Check Be? (flx0033);
  Adult Map in the Same App? (flx0034); App Stores or the Open Web? (flx0035); Flag Risky Practices?
  (flx0036); Built-In Safety Check or Leave It to the People Involved? (flx0037);
  May AI Cross a Hard Limit in Fiction? (flx0038).
- **Building, money and growth (8):** How Should the App Be Funded? (flx0039);
  Referral Codes in the Docs? (flx0040); Open Source or All Rights Reserved? (flx0041);
  Community-Made Skins? (flx0042); Many Maps or One Universal Map? (flx0043); Growth or Depth?
  (flx0044); How Far for Accessibility? (flx0045); Translate Early or English First? (flx0046).
- **Partial overlaps only (naming traps — same feature, different question):** flx0014 Show Only Shared
  Yeses? ~ The pair views (xfl0005) / Shared appetite (xfl0007); flx0026 Device Only or Cloud Sync? ~
  Sync cards (xfl0016) / Profiles (xfl0013); flx0033 age check ~ The gate (xfl0020); flx0039 funding ~
  Roster packs (xfl0015) / Roster hosting (xfl0023). None of these is a duplicate: the production topic
  rates usage of the feature, the run01 topic rates the design decision behind it.
- **Geometry:** run01 used slider 37 / triangle 8 / switchbox 1 (guide limit — not a decision). At
  authoring, most of these 2-pole design questions want `trilinear-line`; the genuinely two-dimensional
  ones (e.g. flx0009 More Than Two Sides?, flx0010 Types or Dimensions?) need a per-topic call.
- **Neutrality:** run01 poles are neutral on design choices, but the comparison flags the AI-output and
  adult-content blocks as charged — reword at authoring. Production poles stay first-person on the
  inventory layer (that voice is the feature list's character); the stance layer must not inherit it.
- **Migration:** pure addition (`xfl0033+`); no ID breaks. But 46 new stance topics would more than double
  the skin (32 → 78 topics) — the largest proportional growth in this group, and every sample `count`
  (now 32) goes stale until ratings are filled.

### REDUNDANT / DUPLICATE

- **The guide (xfl0022) / The guide's version (xfl0024)** — the comparison's one near-duplicate pair.
  Same feature; xfl0024 is a version fork ("stay at 5.0, steady, or step to 5.1?"). It is also
  time-sensitive: 5.0 vs 5.1 dates. Candidate for merge or for moving xfl0024 to the stance layer
  (it is already a design question, not usage) — see LAYER DECISION.
- **Naming traps, NOT duplicates:** Scene Setter (xfl0010) / Scene Sentinel (xfl0031) — highest name
  similarity in the skin (0.77 by string measure) but two different tools; Roster packs (xfl0015) /
  Roster hosting (xfl0023) — packs vs hosting, adjacent not identical; Leaning and appetite (xfl0002) /
  Shared appetite (xfl0007) — own appetite vs the pair's shared appetite (different flank by the
  house taper rule). Do not merge any of these on name similarity alone.

### LAYER DECISION

- **Synthesis:** inventory = existing 32 feature-usage topics; stance = run01's 46 design questions.
  Decision (c) (Flex remains a skin) is respected — no deletion recommended.
- **The split is NOT clean as "existing → inventory".** Six production topics are already design/stance
  questions, not usage: The guide's version (xfl0024), Eastern stacks (xfl0026 — see below),
  The civilizational octad (xfl0027), The next skin (xfl0029), Roster hosting (xfl0023),
  Who sees what (xfl0028). A mechanical move misfiles them. They need sorting topic-by-topic at build time.
- **No inventory layer file exists.** Must be built (format precedent above). If the 6 design-flavoured
  topics move to stance, the inventory is 26 topics, not 32.
- **Tension to record honestly (Consolidated Report §Flex + comparison §12):** both versions are about
  the app itself; this is product research, and "a feedback channel or a roadmap vote may serve better
  than a skin". Flex is also the most contaminated skin in the catalog. Decision (c) closes the
  remain-a-skin question, but the vehicle question is real and should not be papered over in the plan.
  The "combine" verdict here is one of the least-trusted in the report ("two different skins").

### ALREADY IMPLEMENTED (comparison claims that current production already satisfies)

- **Placeholder domain line — FIXED in production.** The JSON `domain` was `flex.capades.io` at first add
  (commit `8e55a96`) and still was immediately before Item 55; commit `92d03bc` (Item 55 churn,
  2026-12-02, post-freeze) changed it to the descriptive line
  "FlexCapades — Using the Maps: Rating, Comparing, Planning & Keeping". The research doc's §297 claim
  that the JSON domain is the placeholder is now stale (its line-3 header still reads
  "Domain: flex.capades.io"). No action needed on the JSON.
- **Empty `question` fields — FIXED in production.** Research doc §297 claims all 32 topics have an empty
  `question` field with questions only in hovertips. Verified 2026-12-03: **0 of 32** topics lack a
  `question` (e.g. xfl0008 carries the full Circle Minus question). Stale claim; no action.
- **8th archetype.** The Minus-First Indaba Convenor exists in production (added by `92d03bc`); the
  comparison's count of 7 is out of date.
- **Circle Minus wording.** xfl0008 "feud" → "disagreement" per owner ruling (commit `a7edbed`,
  2026-12-02) — question, hovertip and two pole texts changed; nothing else.

### NEEDS OWNER RULING

1. **The Lawgiver** (person-specific author portrait; `about`: "The project's lawgiver — he ruled every
   line on this map…"). Synthesis says drop from any public skin; Consolidated Report lists it as a cheap
   defect fix. It is an archetype matter (review suspended) and a deletion — owner ruling required either way.
2. **Sorting the 6 design-flavoured production topics** (xfl0023, xfl0024, xfl0026, xfl0027, xfl0028,
   xfl0029) between inventory and stance — the synthesis's blanket "existing → inventory" does not fit them.
3. **The civilizational octad (xfl0027).** Its question says the eight-pole topic "was drafted for Polis
   and set aside. Should it be homed, or left out?" The Civilizational Octad was ruled forgotten
   (Nov 26, not to be re-raised) — yet the topic still ships in production Flex. Keep, retire, or leave
   as a historical question? Owner ruling; do not delete without it.
4. **Eastern stacks (xfl0026).** A question about *Forescapades'* content ("Forescapades holds the
   Abrahamic traditions and no Eastern ones… Should they be added?") sitting in Flex. Move to Fores,
   keep in Flex, or drop? Cross-skin misplacement; owner ruling.
5. **The guide's version (xfl0024):** merge into The guide (xfl0022), move to stance, or keep as a
   time-sensitive inventory topic (5.0 vs 5.1 will date)? Deletion/merger needs a ruling + ratings re-pointing.

### NOTES

- **Blind status: NOT blind (owner order)** — run01 Flex was built with the app documentation available;
  production Flex *is* app documentation. Most contaminated skin in the catalog; treat the comparison
  as a design review, not an independent check.
- **Post-freeze gap:** the comparisons do not measure Item 55 (`92d03bc`) or the xfl0008 wording change
  (`a7edbed`); the ALREADY IMPLEMENTED items above are post-freeze production work, verified by hand.
- **Comparison rests on names/categories/samples** — spot-checked above; the "one near-duplicate pair"
  claim names no pair, so the xfl0022/xfl0024 identification is mine (most defensible candidate).
- **No statistics are meaningful here** (comparison §3): production poles state "no reliable statistic
  found" throughout; the skin is app documentation, not a sourced map. Do not graft run01's 25%-sourced
  statistics onto feature topics.

---

## 2. Sagecapades (sagecapades.json) — 54 topics, 16 samples

### Production

- **54 topics / 6 categories.** Which model for which job 12 (Writing and thinking 5: xsa0001–xsa0004,
  xsa0047; Everyday use 7: xsa0005–xsa0007, xsa0042–xsa0044, xsa0048); Paying and access 10
  (Free versus paid 6: xsa0008–xsa0011, xsa0039, xsa0054; Access and limits 4: xsa0012–xsa0014, xsa0045);
  Open and closed 11 (Open weights 5: xsa0015–xsa0017, xsa0038, xsa0052; Privacy and data 6: xsa0018–xsa0021,
  xsa0051, xsa0053); Trust and truth 9 (Hallucinations and verification 6: xsa0022–xsa0025, xsa0041, xsa0049;
  Benchmarks and capability 3: xsa0026–xsa0028); Loyalty and switching 5 (xsa0029–xsa0032, xsa0040);
  The assistant's role 7 (xsa0033–xsa0037, xsa0046, xsa0050).
  Widgets: `triangle` 30, `diamond` 22, `xy-switchbox` 2. Meter `allegiance`.
- **16 samples: 8 user-type archetypes + 8 product samples (`kind: "sample"`, count 54 each).**
  Archetypes: The One-Model Loyalist, The Per-Job Picker, The Free-Tier Frugal, The Paying Power User,
  The Privacy-First Local, The Skeptic, The Speed-First Minimalist, The Builder.
  Product samples: ChatGPT, Gemini, Grok, Claude, DeepSeek, Llama, Mistral, Qwen.
  (Comparison says "four named products" and "8 archetypes" — it counted `kind: "archetype"` only and
  named only the big four; production has held 8 product samples since the skin landed. See NOTES.)
- **Pre-existing schema deviation:** category IDs are `cat-which-model`, `cat-paying`, … and subcategory
  IDs `sub-writing-thinking`, … — not the house `xsacNN` / `xsa sNN` pattern. IDs are permanent; do not
  rename. Note only, no action.
- **Time-sensitive by construction:** model lineups, benchmarks, prices and per-model capabilities date
  fast (comparison §11). No snapshot-date mechanism exists.

### MISSING (run01 proposes 44 debate topics, sag0001–sag0044, in 7 blocks — provenance: run01)

Production maps *choosing and living with* assistants; run01 maps *the models as objects of debate*.
Topical overlap is near-zero — the honest finding is two different skins sharing a subject. New IDs
would be `xsa0055+`.

- **Capabilities and limits (7):** Do Models Reason? (sag0001); Will Scaling Get There? (sag0002);
  When Will General AI Arrive? (sag0003); Are Emergent Abilities Real? (sag0004);
  Can We Trust a Model's Visible Reasoning? (sag0005); Do Models Build World Models? (sag0006);
  Can Hallucination Be Fixed? (sag0007).
- **Measuring models (6):** Do Benchmarks Still Mean Anything? (sag0008);
  Trust the Human-Preference Leaderboards? (sag0009); Who Should Test Models? (sag0010);
  Can Tests Show a Model Is Safe? (sag0011); How Should Intelligence Be Measured? (sag0012);
  Do Models Know When They Are Being Tested? (sag0013).
- **Judgment and values (7):** Whose Values Should a Model Follow? (sag0014);
  Should Models Be Politically Neutral? (sag0015); Are Models Too Quick to Refuse? (sag0016);
  Should Models Give Moral Verdicts? (sag0017); Medical and Legal Advice from Models (sag0018);
  Should a Model Have a Character? (sag0019); Should Behaviour Specs Be Public? (sag0020).
- **Honesty, sycophancy and deception (6):** How Serious Is Sycophancy? (sag0021);
  Should Models State Their Confidence? (sag0022); Have Models Shown Real Deception? (sag0023);
  May a Model Ever Lie? (sag0024); Must a Model Admit It Is an AI? (sag0025);
  Should Models Try to Change Minds? (sag0026).
- **Alignment and control (7):** Is Today's Alignment Good Enough? (sag0027);
  Will Interpretability Let Us Check Models? (sag0028); Should a Model Always Accept Correction?
  (sag0029); Is Reward Hacking Inevitable? (sag0030); Can AI Supervise AI? (sag0031);
  Should Models Act as Autonomous Agents? (sag0032); Can Jailbreaks Be Stopped? (sag0033).
- **Models at work in the world (6):** Should Models Remember Users? (sag0034); Chatbots for Homework?
  (sag0035); Can Models Do Original Science? (sag0036); Should Models Diagnose Patients? (sag0037);
  Should Answers Cite Sources? (sag0038); Should Models Help Build Their Successors? (sag0039).
- **Building and keeping models (5):** Should Models Be Able to End Abusive Chats? (sag0040);
  What Should Happen to Old Models? (sag0041); Is Training on AI-Made Data Safe? (sag0042);
  Is Distilling a Rival's Model Fair? (sag0043); Small Local Models or Frontier Giants? (sag0044).
- **Partial overlaps — naming traps (same word, different question; do NOT treat as covered):**
  sag0007 Can Hallucination Be Fixed? ~ Hallucinations (xsa0022, a worry/preference topic);
  sag0008 Do Benchmarks Still Mean Anything? ~ Benchmarks (xsa0026);
  sag0018 Medical and Legal Advice ~ Health questions (xsa0049 — *which product* you'd trust, not
  whether models should give advice); sag0019 Should a Model Have a Character? ~ Model personality
  (xsa0032 — preference for personality, not the should-question); sag0032 Should Models Act as
  Autonomous Agents? ~ Agents and autonomy (xsa0037 — wanting agents, not whether they should act);
  sag0034 Should Models Remember Users? ~ Model memory (xsa0036 — preference, not the should-question);
  sag0037 Should Models Diagnose Patients? ~ Health questions (xsa0049, product ranking);
  sag0038 Should Answers Cite Sources? ~ Citations (xsa0023);
  sag0044 Small Local Models or Frontier Giants? ~ Self-hosting (xsa0051) / Running models locally
  (xsa0016) / Open weights (xsa0015). In each case the run01 topic is a stance question the production
  topic does not ask; the pair must both survive, or the production topic must be re-framed — not silently
  counted as done.
- **Geometry:** run01 used triangle 26 / slider 17 / switchbox 1 (guide limit). At authoring, most of
  these are 2-pole questions → `trilinear-line` (middle a real position, e.g. sag0015 political
  neutrality) or `xy-switchbox` where two crossed questions; 3-position ones → `triangle`.
- **Neutrality:** run01 is question-based and neutral (no named companies on poles). That is the point:
  the stance layer must not inherit production's product-ranking poles.
- **Migration:** pure addition (`xsa0055+`); 44 new topics would take the skin 54 → 98 topics — the
  largest absolute growth in this group. Sample `count` (now 54) goes stale on all 16 samples until
  ratings are filled for the new topics.

### REDUNDANT / DUPLICATE — the worst in the catalog (23 pairs by the report's script measure)

- **The "Best model for X" diamond cluster — the core problem.** Eight near-identical ranking topics
  (same `diamond` widget, same 4-product pole sets, only the job differs): Best model for writing
  (xsa0001), coding (xsa0002), reasoning (xsa0003), research and search (xsa0004), images and media
  (xsa0006), voice (xsa0007), learning (xsa0047), data and spreadsheets (xsa0048). Worst name-similarity
  pairs (string measure): reasoning/learning 0.89, coding/reasoning 0.84, writing/learning 0.84,
  writing/coding 0.84, writing/reasoning 0.83, coding/learning 0.82. The report's 23-pair count sits
  inside this cluster plus the wider ranking set below; the exact pair list depends on the script's
  threshold, but the cluster is unambiguous.
- **The wider product-ranking set (same structural duplication):** Best open model (xsa0017),
  Best free model (xsa0038) — pair similarity 0.80; Most trusted model (xsa0025); Recommending a model
  (xsa0042); Health questions (xsa0049); The model you'd hand to family (xsa0050);
  Best model in other languages (xsa0043); Best AI inside your work apps (xsa0044);
  The everyday assistant (xsa0005). That is **13 product-ranking diamond topics** doing the same job
  ("which product wins?") with slightly different pole sets.
- **Content duplicates by different names:** Running models locally (xsa0016) / Self-hosting (xsa0051) —
  same ground, both live; Open weights (xsa0015) / Open weights and licence (xsa0052) — same stem,
  licence angle is the only difference; Tool versus companion (xsa0033) / The AI as companion (xsa0046) —
  same companion question twice.
- **Name-similar but NOT duplicates:** Model loyalty (xsa0029) / Model personality (xsa0032) /
  Model memory (xsa0036) — similar names, different content. Do not merge on names.
- Synthesis says: demote/merge the near-duplicate "best model for X" topics. Any merge deletes topic IDs
  and re-points sample ratings — owner ruling required (see below).

### LAYER DECISION

- **Synthesis:** inventory = existing consumer-habit topics (which-model-for-which-job, paying and access,
  loyalty), **made product-neutral: no poles that rank named companies**; stance = run01's 7 debate
  blocks + institution archetypes. Fit called "natural" — but this is a least-trusted combine
  (scopes barely overlap; Consolidated Report names Sage among them).
- **The product-neutrality condition is a rewrite, not a move.** The 13 product-ranking diamond topics
  cannot transfer to the inventory layer as-is: their poles *are* product names. Making them
  product-neutral means re-poling to generic capability poles (e.g. "careful prose / fast drafting /
  long documents / unfiltered voice" instead of Claude / ChatGPT / Gemini / Grok) — a substantive
  re-authoring of ~13 topics, plus deciding the fate of the 8 product samples, whose entire content is
  "I am this product". That decision is not in the four layer decisions.
- **No inventory layer file exists.** Must be built. The inventory as specified (consumer habits,
  product-neutral) does not yet exist in production — it has to be authored, not extracted.
- **Time-sensitivity:** synthesis says "time-sensitive topics need a snapshot date". No snapshot-date
  field exists in the schema (see group header). The topics that need it most are the model-lineup and
  benchmark topics on both layers (xsa0001–xsa0007, xsa0017, xsa0025, xsa0038, xsa0042–xsa0044,
  xsa0047–xsa0050; sag0002–sag0004, sag0008–sag0009, sag0011–sag0013).

### ALREADY IMPLEMENTED (comparison claims that current production already satisfies, or gets wrong)

- **Evaluative pole descriptions on Most responsible company (xsa0041): NOT in current JSON.**
  The comparison (§6) quotes company-level descriptions ("The safety-first lab with a public
  constitution", "The biggest lab, setting the pace", …) as production pole text. Verified 2026-12-03:
  xsa0041's four poles are bare labels (Anthropic / OpenAI / Google / xAI) with `text: null`. Either the
  descriptions lived only in the research document or they were stripped before the comparison was
  written. **Do not act on the quoted wording — verify before any rewrite.** The live neutrality issue
  is different and real: evaluative parentheticals *inside pole labels* on the Best-model diamonds,
  e.g. Best model for writing (xsa0001) "Grok (punchy, unfiltered voice)", Best model for voice
  (xsa0007) "Grok (voice mode)" vs "Claude" bare, The model you'd hand to family (xsa0050)
  "Grok (the loose one — maybe not)". Those parentheticals flatter or damn one product and need
  neutralising wherever the topics land.
- **Deployment-axis topics already in production:** xsa0042–xsa0054 (incl. Best model for learning,
  Best model for data and spreadsheets, Buying for a whole company, Best model in other languages,
  Best AI inside your work apps, The cost of running at scale) arrived with the Nov 30 Sage merge —
  before the freeze, so the comparison should have seen them. They are part of the 54, not new.
- **Nothing else from run01 is in production.** No debate topic (sag0001–sag0044) exists under any name
  except the partial overlaps listed under MISSING.

### NEEDS OWNER RULING

1. **Product-neutral inventory: re-pole or drop?** The 13 product-ranking diamonds — re-pole to generic
   capability poles, keep product names on the inventory layer (against the synthesis), or drop the
   ranking topics? And do the 8 product samples survive? (Archetype/sample matter + content deletion —
   ruling required; sample review suspended in any case.)
2. **Should a skin about AI models name products at all?** Synthesis says not on stance-map poles.
   Owner to confirm that rule holds for the inventory layer too, or carve out an exception.
3. **Snapshot-date field:** new schema field for time-sensitive topics (shared with Tech). Schema change
   — owner/architect ruling on field name, format, and which topics carry it.
4. **Near-duplicate merges:** which "Best model for X" topics merge, which stay, and what the merged
   topic is called. Merging deletes IDs and re-points 16 samples' ratings — owner ruling + ratings work.
5. **Category-ID deviation** (`cat-*` / `sub-*` instead of `xsacNN`): leave as-is (IDs permanent).
   No ruling needed, recorded so nobody "fixes" it.

### NOTES

- **Blind status: NOT fully blind.** Run01 Sage was exposed to the app's own Flex documentation wording
  (audit 119, 124). The comparison notes its author is Grok Bot and one production archetype is named
  Grok; "no weight was put on that".
- **Comparison inaccuracies (verified):** "four named products" — production has 8 product samples
  (ChatGPT, Gemini, Grok, Claude, DeepSeek, Llama, Mistral, Qwen); "8 archetypes" counts
  `kind: "archetype"` only (16 samples total); the xsa0041 evaluative descriptions quoted in §6 are
  not in the current JSON. Treat the comparison's sample/wording claims as unchecked against the live file.
- **Cross-skin overlap (brief):** "Can Models Do Original Science?" (sag0036) recurs across Theori,
  Experi, Simul, Matter (Consolidated Report §AI cluster); Sage's AI-governance ground overlaps Tech's
  AI Rules and Risks block (tec0001–tec0007) and Nous (machine minds, AI welfare). The report suggests
  a shared AI treatment or linked cross-skin topics instead of five partial ones — no new skin proposed
  here, per instructions; flagged for the coordinator.
- **The comparison's "Most topics one archetype holds at 80+: 37"** reflects the product-sample rating
  shape (a product sample rates its own topics at 80+); not independently re-verified here.

---

## 3. Aesthcapades (aesthcapades.json) — 50 topics, 9 samples

### Production

- **50 topics / 7 categories.** Visual Art 6 (xae0001–xae0004, xae0038, xae0039); Music & Sound 4
  (xae0005–xae0007, xae0037); Story & Word 8 (xae0008–xae0010, xae0040–xae0042, xae0049, xae0050);
  Beauty & Adornment 3 (xae0011–xae0013); Space & Place 3 (xae0014–xae0016);
  Taste & Judgment 17 — subcategorised (Beauty & Value 7: xae0017–xae0021, xae0045, xae0048;
  Form & Meaning 5: xae0022, xae0032, xae0036, xae0043, xae0046; Artist & Audience 5: xae0033–xae0035,
  xae0044, xae0047); Food & Flavor 9 (xae0023–xae0031).
  Widgets (widest spread in this group, 8 kinds): `trilinear-line` 22, `xy-switchbox` 10, `triangle` 7,
  `linear-sliders` 6, `diamond` 2 (Theories of Beauty xae0021; What counts as art? xae0045),
  `star-radar` 1 (Five Tastes xae0026), `heptad-radar` 1 (Dietary Identity xae0027),
  `monopole-slider` 1 (Keto xae0028, `type: "single"`). Meter `taste`.
- **9 samples, all `kind: "archetype"`, count 50 each:** Classicism, Romanticism, Modernism,
  Postmodernism, The Cultural Omnivore, The Formalist Purist, The Avant-Garde Provocateur,
  The Everyday Epicurean, The Documentary & Vernacular Photographer.
  (Comparison counted 8 — the Photographer is the 9th; see ALREADY IMPLEMENTED.)
- **21 one-word topic names** (comparison's count, verified): Depiction, Era, Materiality, Performance,
  Fiction, Tragedy, Enhancement, Style, Fashion, Architecture, Interiors, Landscape, Culture, Amount,
  Imperfection, Eating, Heat, Dining, Keto, Meals, Food. Unclear in isolation ("Era", "Amount", "Heat").

### MISSING (run01 proposes 42 philosophy/policy topics, aesth0001–aesth0042, in 6 blocks — provenance: run01)

Production asks what you like; run01 asks what is true or fair about art. New IDs would be `xae0051+`.

- **Beauty and judgement (7):** Is Beauty Objective (aesth0001); A Standard of Taste (aesth0002);
  Universal Beauty (aesth0003); Evolution and the Origins of Art (aesth0004); Aesthetic Testimony
  (aesth0005); Disinterested Judgement (aesth0006); Brain Science of Beauty (aesth0007).
- **What art is (7):** Defining Art (aesth0008); Must Art Be Beautiful (aesth0009);
  Intention and Meaning (aesth0010); Form or Content (aesth0011); Skill and the Idea (aesth0012);
  Moral Flaws in Works (aesth0013); Expression in Instrumental Music (aesth0014).
- **Taste, class and culture (7):** High and Popular Art (aesth0015); Taste and Class (aesth0016);
  The Canon (aesth0017); Cultural Appropriation in Art (aesth0018); Everyday Aesthetics (aesth0019);
  Appreciating Nature (aesth0020); Separating Art from Artist (aesth0021).
- **Making, machines and authenticity (7):** Can AI Make Art (aesth0022); AI Training on Artworks
  (aesth0023); Authorship of AI-Assisted Works (aesth0024); Forgery and Value (aesth0025);
  Historically Informed Performance (aesth0026); Restoration and Patina (aesth0027); Digital Originals
  (aesth0028).
- **Museums, money and heritage (7):** Restitution of Colonial-Era Collections (aesth0029);
  Free Museum Admission (aesth0030); Public Arts Funding (aesth0031); Excellence or Access (aesth0032);
  Price and Artistic Value (aesth0033); Corporate Sponsorship of Museums (aesth0034);
  Censorship and Withdrawal of Art (aesth0035).
- **Criticism, experience and education (7):** What Critics Are For (aesth0036); Critics or Crowds
  (aesth0037); Arts in the School Curriculum (aesth0038); Does Art Make Us Better (aesth0039);
  Intrinsic or Instrumental Value (aesth0040); Slow Looking (aesth0041); Algorithms and Taste (aesth0042).
- **Already covered (same ground — do not re-add):** aesth0001 Is Beauty Objective ~ Objectivity of
  Beauty (xae0032, name differs); aesth0008 Defining Art ~ What counts as art? (xae0045, name differs);
  aesth0011 Form or Content ~ Surface vs. Depth (xae0036, name differs); aesth0021 Separating Art from
  Artist = **exact title match** with xae0035 (ALREADY IMPLEMENTED).
- **Partial overlaps (naming traps — related ground, different question):** aesth0002 A Standard of Taste
  / aesth0005 Aesthetic Testimony / aesth0036 What Critics Are For / aesth0037 Critics or Crowds ~
  Taste authority (xae0018); aesth0003 Universal Beauty / aesth0009 Must Art Be Beautiful ~
  Theories of Beauty (xae0021); aesth0010 Intention and Meaning ~ Artist vs. Text (xae0034) /
  What art knows (xae0046); aesth0012 Skill and the Idea ~ Craft and the useful arts (xae0047) /
  Virtuosity vs. Rawness (xae0037); aesth0014 Expression in Instrumental Music ~ Music taste (xae0007) /
  Song focus (xae0005); aesth0015 High and Popular Art / aesth0016 Taste and Class ~ Culture (xae0017);
  aesth0019 Everyday Aesthetics ~ Craft and the useful arts (xae0047); aesth0020 Appreciating Nature ~
  Landscape (xae0016); aesth0025 Forgery and Value / aesth0028 Digital Originals ~
  Original Aura vs. Remix (xae0039); aesth0026 Historically Informed Performance ~ Performance (xae0006);
  aesth0027 Restoration and Patina ~ Truth to Materials (xae0038); aesth0033 Price and Artistic Value ~
  Amount (xae0019, weak); aesth0035 Censorship and Withdrawal of Art ~ Autonomy vs. Engagement (xae0033);
  aesth0039 Does Art Make Us Better / aesth0040 Intrinsic or Instrumental Value ~ What art knows
  (xae0046); aesth0041 Slow Looking ~ Solitary Absorption vs. Communal Ritual (xae0044, weak).
- **Genuinely new (no production counterpart):** aesth0004 Evolution and the Origins of Art;
  aesth0006 Disinterested Judgement; aesth0007 Brain Science of Beauty; aesth0013 Moral Flaws in Works;
  aesth0017 The Canon; aesth0018 Cultural Appropriation in Art; aesth0022 Can AI Make Art;
  aesth0023 AI Training on Artworks; aesth0024 Authorship of AI-Assisted Works;
  aesth0029 Restitution of Colonial-Era Collections; aesth0030 Free Museum Admission;
  aesth0031 Public Arts Funding; aesth0032 Excellence or Access; aesth0034 Corporate Sponsorship of
  Museums; aesth0038 Arts in the School Curriculum; aesth0042 Algorithms and Taste.
  That is 16 fully new topics; ~22 more arrive as stance framings of ground production only touches
  as taste; 4 are already covered. Net stance layer if all adopted: ~38 new topics (50 → ~88).
- **Geometry:** run01 used slider 32 / triangle 10 (guide limit). At authoring: 2-pole philosophy
  questions → `trilinear-line` (e.g. aesth0001, aesth0011); the 3-way framings (aesth0008 Defining Art
  has 3+ candidate definitions) → `triangle` or `diamond` per the positions actually offered.
- **Neutrality:** run01's AI-training and restitution topics are contested politically (comparison §6) —
  poles need neutral framing at authoring, not the research document's charge. Production's flaw is the
  opposite: poles flatter both sides ("Demanding Slow Burn" / "Immediate Generous Delight",
  Difficulty & Effort xae0043) — attractive, not neutral. Both layers need a wording pass; neither is
  neutral as shipped/frozen.
- **Migration:** pure addition (`xae0051+`); sample `count` (now 50) goes stale on all 9 samples until
  ratings are filled. Production research is thinly sourced (3 of 140 poles, 2%); run01 carries sourced
  statistics on 42 of 94 poles (45%) — grafting that evidence onto production poles is a separate,
  re-verification-first job (Consolidated Report: graft evidence after re-verifying sources).

### REDUNDANT / DUPLICATE

- **Food cluster (4 topics on overlapping ground, all in Food & Flavor):** Eating (xae0023) / Dining
  (xae0025) / Meals (xae0029) / Food (xae0030) — what you eat, where/how you eat, and the food itself,
  split four ways with no clean seam. Strongest internal-redundancy candidate in this skin.
  (Keto xae0028 sits in the same category as a single-diet monopole — a different kind of oddity; see NOTES.)
- **Theories of Beauty (xae0021) / Objectivity of Beauty (xae0032)** — same question (is beauty
  objective / what is beauty) from two framings; name similarity 0.62.
- **Materiality (xae0004) / Truth to Materials (xae0038)** — same material-honesty ground (0.55).
- **Artist & Audience triple (one relation, three angles):** Autonomy vs. Engagement (xae0033) /
  Artist vs. Text (xae0034) / Separating Art from Artist (xae0035). Overlap is real but each asks a
  distinguishable question; demote/merge only on a content read, not on names.
- **Borderline, probably fine:** Song focus (xae0005) / Story focus (xae0009) — same "focus" frame,
  different domains (music vs story); Story focus (xae0009) / Story medium (xae0010) — focus vs medium.
  Leave unless a content read says otherwise.
- Run01 itself has two near-duplicate pairs (comparison §4, unnamed) — not enumerated here; the
  production-side list above is verified by hand against the JSON.

### LAYER DECISION

- **Synthesis:** inventory = existing domain tastes (visual art, music, fiction, food, fashion, space and
  place), with one-word names rewritten as questions and the 17-topic Taste & Judgment category split;
  stance = run01's What Art Is; Making, Machines and Authenticity; Museums, Money and Heritage (+
  archetype set, sourced statistics). Called "one of the cleanest splits" — and it is, for the three
  named stance blocks.
- **Unassigned in the synthesis:** run01's other three blocks — Beauty and Judgement (7),
  Taste, Class and Culture (7), Criticism, Experience and Education (7). They straddle the split:
  Beauty and Judgement and Taste/Class overlap production's Taste & Judgment category, and Criticism
  overlaps Taste authority (xae0018). The plan must decide where each of those 21 topics lands;
  the synthesis does not say.
- **No inventory layer file exists.** Must be built. Note the inventory as specified is *mostly* the
  existing 50 topics — but the one-word rewrites (21 names → questions) and the Taste & Judgment split
  are re-authoring, not extraction.
- **Taste & Judgment split:** 17 topics across 3 subcategories (Beauty & Value 7, Form & Meaning 5,
  Artist & Audience 5). Splitting means new category IDs (`xaec08+` per house rule) and moving topics
  between categories; category names are load-bearing (icon color/glyph looked up by NAME — AGENTS.md #4),
  so new category names need catalog entries in the same pass. Owner ruling on the new category names.

### ALREADY IMPLEMENTED

- **Separating Art from Artist** — run01 aesth0021 is an exact title match for production xae0035.
  Already in production; do not re-add. (The run01 framing may still enrich its research/statistics.)
- **Same-ground coverage (name differs):** Is Beauty Objective ~ xae0032 Objectivity of Beauty;
  Defining Art ~ xae0045 What counts as art?; Form or Content ~ xae0036 Surface vs. Depth.
  These three run01 topics are satisfied in substance; only the stance framing/wording differs.
- **9th archetype.** The Documentary & Vernacular Photographer exists in production (added by Item 55,
  `92d03bc`); the comparison's count of 8 is out of date.
- **Production strengths run01 lacks (do not lose in the split):** food (Dining, Food, Heat), fashion,
  interiors — run01 omits personal taste entirely and has only two music/performance topics
  (comparison §9/§13). The inventory layer is what preserves them.

### NEEDS OWNER RULING

1. **Where the three unassigned run01 blocks land** (Beauty and Judgement; Taste, Class and Culture;
   Criticism, Experience and Education — 21 topics). Stance, inventory, or split topic-by-topic?
2. **Taste & Judgment split:** new category names and which topics move where. (New category IDs are
   mechanical; the names and the moves are the ruling.)
3. **One-word-name rewrites:** all 21 names rewritten as questions, or only the unclear ones
   ("Era", "Amount", "Heat" vs "Fashion", "Tragedy", "Keto")? Name changes only — IDs stay — but the
   scope is a ruling, and renamed topics need their questions/hovertips rewritten to match.
4. **Performing arts and games as new inventory topics.** Neither skin names film, theatre or games
   (comparison §11); synthesis says add them "if the inventory is extended". New content, new IDs
   (`xae0051+`), new ratings burden — owner ruling on scope (which art forms, how many topics).
5. **Food-cluster merge/demote:** Eating / Dining / Meals / Food (xae0023/0025/0029/0030) — merge to
   fewer topics or keep four? Deletion/merger needs a ruling + ratings re-pointing.

### NOTES

- **Blind status: blind (clean).** Built from the three guides and the open web; no production file
  opened before the freeze. The most trustworthy comparison in this group.
- **Loaded wording flagged (both sides):** production flatters both poles (xae0043 "Demanding Slow Burn"
  / "Immediate Generous Delight"); run01's AI/restitution topics are politically charged. Neither side
  is neutral as it stands.
- **Keto (xae0028)** is a single-diet monopole (`type: "single"`) inside a taste map — a practice, not
  a taste position. It fits the inventory layer naturally and would be odd on the stance layer; if the
  layers are built by moving topics, Keto is an inventory topic by definition. Same logic applies to
  Dietary Identity (xae0027, heptad-radar of diets).
- **No film / theatre / games** in either version — the clearest coverage gap in the skin; see ruling (4).
- **Aesth production research is thinly sourced** (3/140 poles, 2%; 9 author-year strings in 86 KB) vs
  run01 (42/94 poles, 45%; 287 author-year strings). Grafting run01 evidence onto production poles is
  worthwhile here — after re-verifying sources (Consolidated Report recommendation 4 names Aesth
  explicitly as a graft-first skin).

---

## 4. Techcapades (techcapades.json) — 40 topics, 8 samples

### Production

- **40 topics / 6 categories.** AI & Intelligence 8 (xte0001–xte0003, xte0023–xte0025, xte0034, xte0038);
  Privacy & Surveillance 7 (xte0004–xte0007, xte0026, xte0027, xte0037); Screens & Attention 6
  (xte0008–xte0010, xte0029–xte0031); Connection & Social Media 7 (xte0011–xte0014, xte0028, xte0036,
  xte0040); Digital Identity & Self 3 (xte0015–xte0017); The Machine Future 9 (xte0018–xte0022,
  xte0032, xte0033, xte0035, xte0039). Widgets: `trilinear-line` 29, `triangle` 9,
  `star-radar` 1 (AI Impact xte0001), `linear-sliders` 1 (Hard Atoms vs. Digital Bits xte0022).
  Meter `stance`.
- **8 samples, all `kind: "archetype"`, count 40 each:** Techno-Optimist & Effective Accelerationist
  (e/acc); The AI Safety Advocate; Cypherpunk & Cryptographic Privacy Sovereign; The Open-Source Commons
  Builder; Digital Minimalist & Humane Technologist; Algorithmic Justice & Democratic Tech Critic;
  AI-Companionship Embracer & Transhumanist Enhancer; The In-Person Connection Traditionalist.
  (Comparison says 6 archetypes — production has 8; the two newer ones are the companionship-enhancer
  and in-person-traditionalist. See NOTES.)
- **9 one-word names:** Tradeoff (xte0006), Notifications (xte0009), Connection (xte0012),
  Participation (xte0013), Identity (xte0015), Self-presentation (xte0016), Automation (xte0018),
  Transhumanism (xte0019), Pace (xte0020).
- **Time-sensitive by construction:** legislation-based topics date (comparison §13). No snapshot-date
  mechanism exists (shared with Sage).

### MISSING (run01 proposes 44 policy topics, tec0001–tec0044, in 7 blocks — provenance: run01)

Production asks how you live with technology; run01 asks how it should be governed. New IDs would be
`xte0041+`.

- **AI rules and risks (7):** How to Regulate AI (tec0001); Extinction Risk from AI (tec0002);
  Pausing Frontier AI (tec0003); Open or Closed Model Weights (tec0004); Frontier AI Safety Laws
  (tec0005); Who Pays When AI Causes Harm (tec0006); Autonomous Weapons (tec0007).
- **Privacy and data (7):** Comprehensive Privacy Law (tec0008); Data Brokers (tec0009);
  Encryption and Lawful Access (tec0010); Police Facial Recognition (tec0011);
  Behavioural Advertising (tec0012); Nothing to Hide (tec0013); Online Anonymity (tec0014).
- **Platforms and speech (7):** Content Moderation Duties (tec0015); Section 230 (tec0016);
  Fact-Checks or Community Notes (tec0017); Deplatforming Leaders (tec0018); Algorithmic Feeds
  (tec0019); Breaking Up Big Tech (tec0020); Foreign-Owned Apps (tec0021).
- **Children, screens and wellbeing (7):** Social Media and Teen Mental Health (tec0022);
  A Minimum Age for Social Media (tec0023); Age Verification Online (tec0024); Phones in Schools
  (tec0025); Screen Time for Young Children (tec0026); Laptops and Tablets in Class (tec0027);
  Liability for Addictive Design (tec0028).
- **Truth, fakes and elections (5):** Sexual Deepfakes (tec0029); Labelling AI-Made Content (tec0030);
  Government Pressure on Platforms (tec0031); Social Media and Polarisation (tec0032);
  Fighting Misinformation (tec0033).
- **The digital state and security (6):** National Digital ID (tec0034); Digital Euro and Cash (tec0035);
  A Strategic Bitcoin Reserve (tec0036); Banning Ransom Payments (tec0037);
  Security Duties for Software (tec0038); Algorithms in Public Services (tec0039).
- **Living with machines (5):** Right to Repair (tec0040); Data Centres and Energy (tec0041);
  The Digital Divide (tec0042); Self-Driving Cars (tec0043); Techno-Optimism (tec0044).
- **Already covered (same ground — do not re-add):** tec0007 Autonomous Weapons ~ AI weapons and
  military use (xte0038, name differs); tec0010 Encryption and Lawful Access ~ Government backdoors
  (xte0037 — production is narrower, the backdoor case of the general question);
  tec0015 Content Moderation Duties ~ Speech and moderation (xte0036, name differs);
  tec0020 Breaking Up Big Tech ~ Platform power and antitrust (xte0040, name differs);
  tec0040 Right to Repair ~ Right to Repair & Hackability (xte0027, same ground);
  tec0041 Data Centres and Energy ~ Energy and climate cost of compute (xte0034, name differs).
  That is 6 run01 topics already in production in substance.
- **Partial overlaps (naming traps — related ground, different question):** tec0001 How to Regulate AI /
  tec0005 Frontier AI Safety Laws ~ AI Governance & Safety (xte0024); tec0002 Extinction Risk from AI ~
  AI Capability Horizon (xte0023); tec0016 Section 230 ~ Speech and moderation (xte0036 — the US
  liability rule vs the general moderation question); tec0022 Social Media and Teen Mental Health ~
  Smartphones & Childhood (xte0029); tec0026 Screen Time for Young Children ~ Screen time (xte0008) +
  Smartphones & Childhood (xte0029); tec0031 Government Pressure on Platforms ~ Speech and moderation
  (xte0036) / Platform power and antitrust (xte0040); tec0032 Social Media and Polarisation ~
  Digital Public Square (xte0028); tec0035 Digital Euro and Cash / tec0036 A Strategic Bitcoin Reserve ~
  Crypto & Programmable Money (xte0033 — different questions about money, not the same topic);
  tec0044 Techno-Optimism ~ Pace (xte0020) / Technological Determinism vs. Agency (xte0021);
  tec0004 Open or Closed Model Weights ~ no Tech counterpart (cross-skin: Sage's Open weights,
  xsa0015, covers the ground).
- **Genuinely new (no production counterpart):** tec0003 Pausing Frontier AI;
  tec0006 Who Pays When AI Causes Harm; tec0008 Comprehensive Privacy Law; tec0009 Data Brokers;
  tec0011 Police Facial Recognition; tec0012 Behavioural Advertising; tec0013 Nothing to Hide;
  tec0014 Online Anonymity; tec0017 Fact-Checks or Community Notes; tec0018 Deplatforming Leaders;
  tec0019 Algorithmic Feeds; tec0021 Foreign-Owned Apps; tec0023 A Minimum Age for Social Media;
  tec0024 Age Verification Online; tec0025 Phones in Schools; tec0027 Laptops and Tablets in Class;
  tec0028 Liability for Addictive Design; tec0029 Sexual Deepfakes; tec0030 Labelling AI-Made Content;
  tec0033 Fighting Misinformation; tec0034 National Digital ID; tec0037 Banning Ransom Payments;
  tec0038 Security Duties for Software; tec0039 Algorithms in Public Services;
  tec0042 The Digital Divide; tec0043 Self-Driving Cars.
  That is 26 fully new topics; net stance layer if all adopted: 38 run01 topics not already covered
  (26 fully new + 12 partial framings); if all added as new topics, 40 → 78.
- **Geometry:** run01 used slider 23 / triangle 21 (guide limit). At authoring: 2-pole policy questions
  → `trilinear-line` (e.g. tec0016 Section 230 — keep / repeal / reform is a genuine 3-position line,
  so `trilinear-line` with a real middle, or `triangle` if three distinct positions are offered);
  multi-position questions (tec0039, tec0001) → `triangle`/`diamond` per the positions offered.
- **Neutrality — the flagged problem in this skin:** Crypto & Programmable Money (xte0033) asks
  "Are decentralized blockchains vital financial freedom tools, or wasteful speculative casinos?" and
  pits "Censorship-Resistant Ledgers: Permissionless digital cash protects dissidents…" against
  "Regulated Sovereign Money: Democratic monetary policy … serve society far better". The question
  itself takes a side ("wasteful speculative casinos") and both poles argue in their own voice.
  Rewrite at authoring (synthesis: remove/demote evaluative wording). Run01 wording is neutral
  throughout and is the model for the rewrite.
- **Migration:** pure addition (`xte0041+`); sample `count` (now 40) goes stale on all 8 samples until
  ratings are filled. Production research is comparatively well sourced (17 of 113 poles, 15%;
  36 author-year strings) vs run01 (28 of 109, 26%; 132 author-year strings) — evidence grafting is
  lower-priority here than in Aesth.

### REDUNDANT / DUPLICATE

- **Data tradeoff (xte0004) / Tradeoff (xte0006) — the comparison's one pair, and it is a NAME
  collision, not a content duplicate.** xte0004 asks the classic data tradeoff ("what do you give up,
  and what do you get?"); xte0006 asks when safety and freedom conflict, which wins. Different
  questions, near-identical names, same category (Privacy & Surveillance). Fix = rename xte0006
  (name change only, ID stays — e.g. "Safety vs. freedom"), not a merge. No content is deleted.
- **Nothing else substantive.** Next-highest name similarities are Digital Detox (xte0010) /
  Digital legacy (xte0017) (0.67) and Notifications (xte0009) / Participation (xte0013) (0.62) —
  different content; do not touch.

### LAYER DECISION

- **Synthesis:** inventory = existing personal digital-life topics (Screens & Attention, Digital Identity,
  everyday Machine Future habits); stance = run01's AI Rules and Risks, Platforms and Speech,
  Children, Screens and Wellbeing, and the Digital State (+ role archetypes); existing ideological
  archetypes "can live on this layer"; rewrite evaluative pole wording. Fit called "natural".
- **Unassigned in the synthesis:** run01's other three blocks — Privacy and Data (7),
  Truth, Fakes and Elections (5), Living with Machines (5). Living with Machines is the closest to
  inventory (Right to Repair and Data Centres are already production topics); Privacy and Data and
  Truth/Fakes are plainly stance. The plan must place these 17 topics; the synthesis does not say.
- **Production topics mostly stay on stance already:** AI & Intelligence, Privacy & Surveillance and
  Connection & Social Media are stance topics, not inventory — only Screens & Attention (6),
  Digital Identity & Self (3) and part of The Machine Future move to inventory. The inventory layer is
  therefore small (~12–15 topics) unless Living with Machines joins it.
- **No inventory layer file exists.** Must be built.
- **Reorganise:** synthesis says "merge production's 3-topic category" — Digital Identity & Self
  (xtec05: Identity xte0015, Self-presentation xte0016, Digital legacy xte0017). Merge into what?
  Candidates: Screens & Attention (identity is presented on screens) or Connection & Social Media.
  Merging categories moves topics and needs new/existing category names to be load-bearing-safe
  (AGENTS.md #4); owner ruling on the destination.
- **Snapshot-date marker:** synthesis asks for "a dated-snapshot marker for legislation-based topics"
  (tec0001, tec0005, tec0008, tec0016, tec0023–tec0024, tec0034–tec0037, plus production xte0037).
  Same schema gap as Sage — see NEEDS OWNER RULING.

### ALREADY IMPLEMENTED

- **Six run01 topics already in production in substance** (name differs): Autonomous Weapons ~
  xte0038; Encryption and Lawful Access ~ xte0037 (narrower); Content Moderation Duties ~ xte0036;
  Breaking Up Big Tech ~ xte0040; Right to Repair ~ xte0027; Data Centres and Energy ~ xte0034.
  Do not re-add; the stance framing/wording may still be enriched from run01.
- **Production's personal-life strengths run01 lacks** (comparison §9): attention, notifications,
  digital legacy, transhumanism — preserved by the inventory layer; run01 is "light on personal digital
  habits" (comparison §13).

### NEEDS OWNER RULING

1. **Snapshot-date field** (shared with Sage): new schema field for legislation-based topics — field
   name, format, which topics carry it, refresh cadence ("How often should legislation-based stance
   topics be refreshed?" — synthesis's open question).
2. **Loaded wording rewrite (xte0033):** scope — question only, or question + both poles? The pole
   texts argue in-voice on both sides; a neutral rewrite re-words all three. Confirm the rewrite
   preserves the two positions rather than softening them into agreement.
3. **Rename xte0006 "Tradeoff"** (name change, ID stays) to separate it from xte0004 Data tradeoff.
   Proposed: "Safety vs. freedom". Confirm the new name.
4. **Merge the 3-topic Digital Identity & Self category:** destination category (Screens & Attention?
   Connection & Social Media? keep as-is?). Moving 3 topics between categories is a restructure.
5. **Where the three unassigned run01 blocks land** (Privacy and Data 7; Truth, Fakes and Elections 5;
   Living with Machines 5 — 17 topics).

### NOTES

- **Blind status: blind (clean).** Built from the three guides and the open web; no production file
  opened before the freeze. (Later commit `810c450`, tie rule, post-dates the freeze and is noted in
  the comparison header.)
- **Comparison count discrepancy:** comparison says 6 archetypes; production has 8 samples, all
  `kind: "archetype"`. The two not named in the comparison are AI-Companionship Embracer &
  Transhumanist Enhancer and The In-Person Connection Traditionalist. Either they post-date the
  comparison's read or the comparison undercounted — either way, current production has 8.
- **Cross-skin overlap (brief):** AI cluster — Sage (capabilities/alignment), Tech (AI rules),
  Nous (machine minds, AI welfare), Praxi (AI at Olympiad level), Polis (partly). Speech/moderation/
  misinformation sits in Tech, Discourse and Polis. "Algorithms in Public Services" (tec0039) vs
  Praxi "Algorithms in Public Decisions" — near-overlap already recorded in METHODOLOGY §4
  (different questions). "Can AI do original science?" recurs across Sage/Theori/Experi/Simul/Matter.
  Consolidated Report suggests a shared AI treatment or linked cross-skin topics — flagged for the
  coordinator; no new skin proposed here.
- **Tech production research is the best-sourced in this group** (15% of poles carry a statistic;
  only Bio at 30% beats it catalog-wide). Evidence grafting from run01 is correspondingly lower value here.

---

## Group summary (for the coordinator)

| Skin | Prod. topics | Prod. samples | Run01 topics | Already covered (substance) | Genuinely new | Net if all adopted |
|---|---|---|---|---|---|---|
| Flex | 32 | 8 | 46 | 0 (+4 partial) | ~42 | 32 → ~78 |
| Sage | 54 | 16 | 44 | 0 (+9 partial) | ~35 | 54 → ~98 |
| Aesth | 50 | 9 | 42 | 4 (+~22 partial) | 16 (+~22 stance framings) | 50 → ~88 |
| Tech | 40 | 8 | 44 | 6 (+12 partial) | 26 | 40 → ~78 |

- **No inventory layer file exists for any of the four.** All four must be built from scratch (Nous
  precedent for format). Flex's inventory is mostly extraction (26–32 existing topics); Sage's must be
  authored product-neutral (does not exist yet); Aesth's is mostly extraction + rewrites + a category
  split; Tech's is small (~12–15 topics) extraction.
- **Least-trusted combines in this group: Flex and Sage** (Consolidated Report names both) — scopes
  barely overlap; "combine" there means "two different skins sharing a file", and the plan should say so.
  Aesth is the cleanest split; Tech is natural.
- **Shared owner rulings needed across the group:** (1) snapshot-date schema field (Sage + Tech);
  (2) product-name policy on Sage (re-pole vs keep vs drop; product samples' fate);
  (3) unassigned run01 blocks (Aesth 21 topics, Tech 17 topics, Flex's 6 design-flavoured production
  topics); (4) Flex's Octad topic (xfl0027) vs the ruled-forgotten Octad, and Eastern stacks (xfl0026)
  sitting in the wrong skin; (5) near-duplicate merges (Sage Best-model cluster; Aesth food cluster)
  — all deletions, all need rulings + ratings re-pointing.
- **Cheap defect fixes (no research needed, Consolidated Report rec. 2):** Flex domain placeholder
  already fixed in production (research doc stale); Tech xte0033 "wasteful speculative casinos";
  Sage diamond parentheticals (e.g. xsa0050 "Grok (the loose one — maybe not)");
  Aesth flattering poles (xae0043); Tech xte0006 rename; Aesth one-word names (21) — plus the
  Lawgiver (archetype matter, review suspended).
- **Comparison inaccuracies found by hand-checking production (for the coordinator's errata):**
  Flex 7 archetypes (actually 8); Sage "four named products" (actually 8 product samples) and the
  xsa0041 evaluative descriptions quoted in §6 are not in the current JSON (poles are bare names);
  Aesth 8 archetypes (actually 9); Tech 6 archetypes (actually 8); Flex research doc §297 claims
  (placeholder domain in JSON; all-32 empty `question` fields) are both stale — fixed in production
  by Item 55 (`92d03bc`, 2026-12-02).
