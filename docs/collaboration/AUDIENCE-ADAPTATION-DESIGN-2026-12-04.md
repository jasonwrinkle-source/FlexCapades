# Audience Adaptation — Design

- **Commission:** `CHATTERINE-2026-12-04-AUDIENCE-ADAPTATION` (Chatterine → Clawdia, 2026-12-04, owner-approved design investigation)
- **Author:** Clawdia, 2026-12-04
- **Status:** Research and design only. No implementation, no deployment, no production document changed. Implementation waits on the owner decisions in §11.
- **Reconciled 2026-12-04:** the owner's Depth-planning clarification (`CHATTERINE-2026-12-04-ADAPTATION-DEPTH-PLANNING`) is folded into §§1, 3, 4, 6, 7, 8, 10 and recorded in §11 — Depth, alone among the axes, has a planning role; Access and Pacing remain rendering-only.
- **Reconciled 2026-12-05:** the owner's rulings D028 and D029 (`CHATTERINE-2026-12-05-D028-D029-RULINGS`) are folded in — D029 settles the shared-depth UI policy the 2026-12-04 reconciliation left open (the recommended shared value is the median of expressed preferences; any participant may propose an adjustment; the guide confirms), written into §8.2 and recorded in §11; D028 (the optional actual-life layer, Oikos first) is recorded in §11 as a ruled adjacent decision and changes nothing in this framework.
- **Reconciled 2026-12-05 (D030 follow-up):** Chatterine's supplementary research proposals (`CHATTERINE-2026-12-05-D030-RESEARCH-RECONCILE` — proposals, not rulings) are reconciled in §8.2 (shared-depth mechanics stated precisely, with fixtures) and §11; the actual/desired distance formulas were verified against stored production data (line formula confirmed; two-pole formula corrected — signed poles, normaliser /400) and the statistical-contribution safeguards checked against D028 (aligned). Full report: `D030-RESEARCH-RECONCILIATION-2026-12-05.md`.
- **Scope:** A generic audience-adaptation framework shared by Scribe and Scene Setter: how generated encounters are *rendered* for the people receiving them — and, through one shared planning-depth value (§3.2), how the encounter's budget is spent between breadth and development — never whose positions it carries, or who may take part.

> **Guiding principle (owner-approved):** *Every stage of life offers a distinctive contribution to collective understanding.*

---

## 1. The design in one page

Adaptation in this framework is a **rendering layer**, not a content layer — with one deliberate, owner-ruled exception, stated here so the headline never misleads: **Depth, alone among the axes, also has a planning role** (§3.2). An encounter is first *decided* — cast, topics, positions, research, operation — by the machinery that already exists (the deterministic encounter planner, the recorded stances, the operation semantics). One shared planning-depth value for the cast may inform that decision: how the encounter's budget is spent between breadth and development. Everything else adaptation does happens afterwards — it renders the decided encounter for a particular reader or listener: plainer or richer language, more or less scaffolding, a slower or faster pace. Apart from that one shared value, adaptation never selects content, never changes a position, and never decides who is allowed in the room.

Three independent axes, set per participant:

1. **Access** — linguistic accessibility: vocabulary load, sentence length, how much is explained inline, how much assumed knowledge the text presumes.
2. **Depth** — intellectual depth: how far implications are developed, how much counter-consideration and evidence is carried, how long the encounter dwells on a topic. Depth works at two levels (§3.2): one *shared planning depth* for the whole cast, which may influence topic selection, and a per-participant *rendering depth*, which varies elaboration within the selected topics only.
3. **Pacing** — processing support: chunking, recap frequency, segment length, check-in cadence, audio speed and pause structure.

The axes are independent because the evidence says they are (§5): a reader can need plain language and full depth (many adults do — §5.4), or sophisticated language and light depth (a skimming expert), or rich language and heavy pacing support (a fluent reader with reduced processing speed). Any design that fuses them into a single "level" silently insults the first reader, bores the second, and fails the third.

**Presets** are named starting points on the three axes — Pre-K, K–2, grades 3–5, 6–8, 9–12, adulthood, wisdom years — offered as conveniences, never as classifications. Every preset is fully overridable per axis, per participant, at any time. A preset describes a *rendering*, never a person.

**Eligibility is not an axis.** Who may encounter what content is decided by the existing age gate and the skin catalogue's adult flags, upstream of and independently from adaptation (§7). Adaptation can only ever render material the participant is already eligible to receive. This is stated as an architectural invariant with named enforcement points, because the failure mode — an adult-only topic rendered "accessibly" into a child's encounter — is exactly the failure this framework must make impossible by construction rather than unlikely by care.

---

## 2. Grounding: what exists today

The framework is designed against the app as it stands on main today, not against an imagined one.

- **Scribe prompt pipeline** (`app/js/modules/05b-scribe.js`, `05b2-scribe-prompts.js`): state carries mode, target, length value/unit, detail level (`concise` / `balanced` / `detailed`), rigor (1–5), operation, and the encounter handoff from Scene Setter. `sxBuildScribePrompt` composes; `sxFinishScribePrompt` appends binding presentation rules — today: the non-flattening clause (discussion mode) and the optional labelled-turns rule for narration (opt-in setting, default off).
- **The encounter planner** (`sxEncounterPlan`, 05b2): deterministic topic selection under a capacity model (words per unit; a detail divisor). The model never re-scores; selection is reproducible from the recorded stances. The one adaptation-adjacent input this design adds is the shared planning depth (§3.2) — a budget parameter set once per encounter; selection remains reproducible from the recorded stances plus that value. Scene Setter builds the same plan (`window.__sxSetterEncounterPlan`, 05d) and hands it to Scribe through `__sxSendGuideToScribe`, which carries the operation and pre-selects it in Scribe.
- **Operations** are shared vocabulary: `cross` ⋈ Communion, `straight` ⊙ Common ground, `minus` ⊖ Circle Minus, `full_arc`, `single`. Setter mirrors the same four for its plans (05d), each with a machine-readable timed format that Scene Sentinel parses back. Non-default operations change prompts only by *adding* a framing section — with the default, prompts are byte-identical to before the chooser existed. That additive, inert-when-off pattern is the house precedent this design follows everywhere.
- **The binding layer never gets reworded.** Setter's deterministic negotiation guide is the record and stays invariant; its AI "readable version" is ruled dry and precise — plain language is already used there, and the standing rule is that rewriting never softens a limit, a safeword, or an exclusion. Adaptation inherits this rule whole (§7.3).
- **Narration** (`10d-scribe-tts-narration.js`): multi-voice, per-turn casting, broker-routed TTS; narration settings (model, speed, per-character cast) live in the broker. Labelled output (Phase 1.5) is an opt-in rendering choice that changes presentation without touching content — the closest existing analogue to what this framework generalises.
- **Eligibility today**: a dedicated gate (`app/gate.html`, `app/gate-assets/gate.js`) sets the `sexcapades_age_verified` flag (cookie / localStorage, honoured on return via `?verified=1`); the skin catalogue (`app/js/skin-catalog.js`) marks `sexcapades` `isAdult: true`. Eligibility is a property of the *skin and the session*, decided before any content pipeline runs. There is no per-topic eligibility layer and no reading-level layer anywhere in the app today.
- **Detail level is not adaptation.** Today's `scribeDetailLevel` and rigor conflate length, density, and assumed sophistication into one dial, and the capacity model spends them together. Nothing in the current app separates *how hard the language is* from *how deep the thinking goes*. That separation is the core of this design.

---

## 3. The core model

### 3.1 One encounter, many renderings

The encounter planner produces one canonical plan: the selected topics, the recorded voices with their stances, the research context, the operation, the movements. That plan is identical for every participant. Rendering profiles are applied at *rendering* time — in the Scribe prompt's presentation layer, in the Setter plan's prose guidance, in narration casting and pacing — never inside the planner. The planner takes exactly one adaptation-adjacent input: the encounter's **shared planning depth** (§3.2), a single value common to the whole cast, set when the encounter is planned. It is a property of the encounter, not of any participant — no participant's own preset or axis settings ever reach the planner individually. Two participants in the same encounter can hold different renderings of the same indaba; what each of them encounters is the same positions, the same research, the same operation, carried in language and pacing fitted to them.

This is what makes mixed-generation encounters (§6) coherent rather than a compromise: nobody gets the "average" rendering, and nobody's rendering edits anybody else's encounter.

### 3.2 The three axes

**Access (linguistic accessibility).** Controls: target vocabulary band; sentence-length ceiling as a prompt instruction; whether terms are glossed inline on first use; whether background is stated or assumed; whether abstract claims are anchored to a concrete example before they are developed. Access is a property of the *text*, measurable after the fact (§10).

**Depth (intellectual depth).** Depth is the one axis with two levels, and the distinction is load-bearing. **Planning depth** is a single value shared by the whole cast, set when the encounter is planned: it spends the capacity model's budget between *breadth* (more topics, less development each) and *development* (fewer topics, each dwelt on longer) — so planning depth may influence which topics the planner selects, and two encounters over the same cast and skin can legitimately select differently at different planning depths. **Rendering depth** is per participant and works only inside the selected set: whether research context is summarised or quoted with provenance; whether implications and tensions are developed or merely noted; whether the closing question is grounded or open. Rendering depth varies *elaboration*, never the topic set — a participant rendered at low depth meets every selected topic, carried more briefly; a participant rendered at high depth meets the same topics, developed further. Two hard rules bind both levels: explicitly selected topics are **never silently dropped** — planning depth spends the budget the planner would have spent anyway, and a topic a participant or guide explicitly chose survives at every planning depth, even if the budget is exceeded and the overrun is shown rather than hidden; and planning depth selects only among topics already eligible for the encounter (§7) — it is a budget dial, not an eligibility input. Depth maps most closely onto the existing length/detail/rigor controls — the design folds those into this axis rather than adding a parallel dial (§8.2).

**Pacing (processing support).** Controls: segment/chunk size; recap and signposting frequency; in Setter plans, the check-in interval (the plan format already carries `CHECK-IN EVERY: N MINUTES`, 1–15); in narration, playback speed and inter-turn pause. Pacing changes the *rate and segmentation* of delivery, never its content.

### 3.3 What adaptation may never touch

- The cast, or any participant's recorded stance (advocacy, receptivity, intensity), note, or marker. The selected topic set is likewise untouchable by *rendering*: no rendering profile may add or remove a topic. Selection itself is influenced only by the shared planning depth (§3.2), under its two hard rules — and never by Access, Pacing, or any individual's settings.
- Research context: adaptation may summarise research for access, but the provenance (that this is research context, not testimony) must survive every rendering — the existing rule that research "explains possible reasons and possible reconsideration conditions, never personal testimony" is rendering-invariant.
- Operation semantics: ⋈ stays connection-first, ⊙ stays agreement-seeking, ⊖ stays difference-first, the full arc stays in sequence. An adapted ⊖ rendering that drifts into ⊙ behaviour is a defect, not a style choice; §10 tests for it.
- Binding content in Setter: limits, safewords, stop signals, exclusions — stated exactly as agreed at every access level (§7.3).
- Privacy: personal notes remain governed by their own sharing flags; adaptation adds no new disclosure path and no new payload field (§7.4).

---

## 4. The presets

Presets are defaults for the three axes, offered at the moment a participant (or a guide setting up an encounter) wants a starting point. They are labelled by the life-stage band they were designed around, because that is how the commission names them — but §11 D1 asks the owner whether the *labels shown to users* should be the stage names or neutral rendering names, since a label a person must apply to themselves carries weight a default does not.

| Preset | Access | Depth | Pacing | Design notes |
|---|---|---|---|---|
| **Pre-K** | Listening-first; text is read aloud or not offered; very short sentences; concrete referents only | Single idea per segment; no hypotheticals carried across segments | Very short segments; frequent recap; guide-paced | For shared listening with a guide, not solo reading. Content eligibility for this preset is the narrowest in the system (§7.2). |
| **K–2** | Beginning-reader text (Lexile text band roughly BR–650L); high-frequency vocabulary; one clause per sentence where possible | Concrete before abstract; positions stated as what someone thinks and why, in story form | Short segments; recap each segment; audio strongly preferred | Reading is still decoding-heavy (§5.1); depth is carried by the conversation, not the text. |
| **Grades 3–5** | Transitional-reader text (roughly 520–1010L); new terms glossed inline | Concrete reasoning fully supported; early hypotheticals with scaffolding ("suppose…") | Moderate segments; recap at movement boundaries | The "learning to read → reading to learn" transition sits inside this band (§5.1); scaffolding, not simplification of ideas. |
| **Grades 6–8** | Independent-reader text (roughly 925–1185L); abstract vocabulary introduced with support | Abstract and hypothetical reasoning available but not assumed (§5.2); evidence introduced as a concept | Standard segments; signposting at movement boundaries | Formal reasoning is emerging and domain-dependent; the rendering offers the scaffold and lets the participant climb. |
| **Grades 9–12** | Full secondary text (roughly 1050–1385L) | Full depth available; counter-consideration and provenance explicit | Standard | Near-adult rendering; the remaining differences are depth defaults, not access. |
| **Adulthood** | Full text; plain-language *available on request* at any depth (§5.4) | Full | Standard | The default rendering is today's rendering. Adulthood is a preset, not the absence of one — adults vary on every axis. |
| **Wisdom years** | Full vocabulary — do **not** simplify lexis (§5.3); clarity comes from structure, not smaller words | Full depth; experience and accumulated knowledge treated as resources the encounter draws on, never as deficits to route around | Increased pacing support by default: smaller chunks, more recap, slower default audio, longer check-in-friendly pauses | There is no age at which this preset switches on (§5.3); it is chosen, like every preset. Its design centre is compensation through structure — the SOC pattern (§5.3) — not reduced expectation. |

Two cross-cutting rules:

- **Presets never gate.** Choosing any preset changes rendering only. No preset unlocks or locks content (§7).
- **Presets are per-participant and revisable mid-encounter.** A guide can raise access support for one segment (a dense research passage) without re-rendering the whole encounter, and a participant can dismiss a preset entirely. The encounter record stores the canonical plan, not the renderings.
- **A preset's Depth setting is a rendering default, not a planning instruction.** It initialises the participant's rendering depth, and it may be one of the expressed preferences the shared planning depth's recommendation is derived from (the median, per D029 — §8.2) when a guide sets the encounter up — but no participant's preset sets the planning depth, and changing a preset mid-encounter never re-plans the encounter.

---

## 5. Evidence base

Every load-bearing claim below is tied to a named source. Where the literature does not support a number, none is given. Where evidence is thin, the design says so and defaults to the participant's own choice rather than a fabricated norm.

### 5.1 Learning to read, and reading to learn

Reading development is staged, and the stages change what text can carry. Chall's stages of reading development (Chall, 1983, *Stages of Reading Development*) describe the well-known pivot in the early school years from *learning to read* to *reading to learn*: before it, most of a young reader's capacity is spent decoding; after it, text itself becomes a channel for new ideas. The Simple View of Reading (Gough & Tunmer, 1986) formalises the same point multiplicatively — comprehension is decoding × language comprehension — which is why the K–2 and 3–5 presets spend their budget on decoding relief and oral delivery rather than on shallower ideas: the ideas can be full-strength if the channel is not.

The Lexile Framework (MetaMetrics) gives the bands used in §4 their empirical footing — typical reader measures, middle 50% by grade: grade 1 ≈ BR120L–295L, grade 3 ≈ 415L–760L, grade 5 ≈ 770L–1080L, grade 8 ≈ 985L–1295L, grades 11–12 ≈ 1130L–1440L; text demand for college and early career sits around 1300L. The bands overlap heavily between adjacent grades — MetaMetrics' own guidance stresses there is no single measure for a grade — which is one reason the presets are defaults on continuous axes, not bins.

### 5.2 Adolescence: abstract reasoning arrives unevenly

Piaget's formal-operational stage (Inhelder & Piaget, 1958) — hypothetical-deductive reasoning, reasoning from premises "suppose it were so" — emerges from around age 11, but the subsequent literature is unambiguous that it is **not universal and not uniform**: large numbers of adolescents and adults do not deploy formal reasoning consistently, and performance depends heavily on schooling, culture, and domain familiarity. A person may reason abstractly in a field they know and concretely in one they don't, at any age. Design consequence: the 6–8 and 9–12 presets *offer* abstraction with scaffolding rather than assuming it, and the adulthood preset does not assume it either. Depth is a dial the participant controls, not a trait the system infers.

### 5.3 Ageing: asynchronous change, no cliff at 60

The strongest single corrective to age-based design is Hartshorne & Germine (2015, *Psychological Science*, n ≈ 48,500): different cognitive abilities peak at strikingly different ages. Processing speed peaked around 18–19; short-term memory improved until about 25 and began declining around 35; emotion recognition peaked in the 40s–50s; **vocabulary — crystallised knowledge — peaked in the late 60s or early 70s**. There is no single age of peak cognition, and no age at which "decline" is a fair summary of a person.

The Seattle Longitudinal Study (Schaie, from 1956; summarised in Schaie & Willis, 2010) adds the longitudinal view: reliably replicable average decrements do not appear before about 60 for most abilities, are reliable for all abilities only by about 74, and arrive ability by ability — perceptual speed and numeric facility earliest (by ~60), verbal ability not until ~81 — with very large individual differences at every age. Cross-sectional studies overstate decline because they confound age with cohort. Design consequences, both load-bearing for the wisdom-years preset:

- **No universal transition at 60** (as the commission requires): the evidence shows gradual, ability-specific, individually variable change, so the framework has no age-triggered behaviour of any kind. The wisdom-years preset is selected, never assigned.
- **Vocabulary and knowledge are strengths, not casualties.** Simplifying the *words* for older readers would spend down their strongest asset. The preset instead supports the genuinely affected systems — processing speed and working memory — through pacing: smaller chunks, recap, signposting, slower audio. This is the selection–optimisation–compensation pattern (Baltes & Baltes, 1990): support the mechanics, honour the accumulation. Working-memory limits themselves are modest for everyone — about four chunks in young adults (Cowan, 2001) — so pacing support is a universal good that the wisdom-years preset merely defaults higher. Cognitive load theory (Sweller, 1988) supplies the mechanism: extraneous load (dense layout, unrecapped chains of reasoning) taxes the same limited channel at every age; reducing it is not condescension, it is engineering.

### 5.4 Plain language is an adult need, not a child marker

The 2003 National Assessment of Adult Literacy (Kutner et al., 2006, U.S. National Center for Education Statistics) found only **12% of U.S. adults** at Proficient health literacy, and only **3% of adults 65+** — in a domain (health) where the readers are motivated and the stakes are personal. The lesson generalises carefully: sophisticated adults routinely meet text they cannot fully use, in unfamiliar domains, under time pressure, in a second language, or when tired or unwell. This is why Access is an independent axis available at full depth in the adulthood preset, and why the framework treats plain language as a *rendering anyone may choose*, never as the children's table. WCAG 2.x Success Criterion 3.1.5 (Reading Level, AAA) encodes the same principle as a standard: when text requires reading ability beyond the lower-secondary level (~9 years of schooling, ISCED level 2), a version that does not should be available. The framework's access axis is, in effect, that criterion generalised from a fallback version to a continuous control.

### 5.5 Mixed generations: the evidence for reciprocity

The guiding principle — every stage of life offers a distinctive contribution — has direct trial evidence behind its strongest form. Experience Corps placed older adult volunteers in elementary schools in roles designed to matter; in the pilot randomised trials (Fried et al., 2004; Rebok et al., 2004, *Journal of Urban Health*), third-graders in programme schools scored significantly higher on standardised reading tests than controls, office referrals for classroom misbehaviour fell by about half, and the volunteers themselves significantly increased physical, cognitive, and social activity. The benefit ran in both directions, by design: the older participants were not helpers appended to a children's programme, nor the children an audience for elders — each side's contribution was load-bearing for the other. §6 designs mixed-generation encounters on exactly that pattern.

Universal Design for Learning (CAST, *UDL Guidelines*) supplies the framing principle for the whole framework: variability between learners is the norm, not the exception, and the correct response is multiple means of representation designed in from the start — which is what per-participant rendering is — rather than a single "normal" rendering plus exceptions.

### 5.6 What the evidence does not support

Honesty about the gaps, because the framework must not pretend to precision it lacks:

- There is **no validated mapping** from a readability score to comprehension for generated, conversational text of the indaba kind. Readability formulas measure surface features of static prose; §10 therefore treats readability measurement as a sampling check with human review, not as a guarantee.
- There is **no reliable evidence base for "wisdom" as a measurable cognitive stage** distinct from accumulated knowledge, emotion regulation, and experience; the Berlin wisdom paradigm (Baltes and colleagues) treats wisdom as expert knowledge in the conduct of life, rare at every age. The preset is named "wisdom years" because the commission names it so; the design makes no claim that selecting it identifies wisdom, and §11 D1 puts the label itself to the owner.
- Direct experimental evidence on *intergenerational structured dialogue formats* (as opposed to mentoring/volunteering programmes like Experience Corps) is thin. §6 is therefore designed from the adjacent evidence plus the project's own principles, and is marked as the section most in need of the owner's judgement and of pilot feedback.

---

## 6. Mixed-generation encounters and reciprocal learning

A mixed-generation encounter is one encounter with a heterogeneous cast or audience — say, a grandparent, a parent, and a teenager encountering the same map — and the framework's answer is already in §3.1: one canonical plan, per-participant renderings. The design adds five specifics:

1. **Bridging is the narrator's job, not the youngest participant's.** In dramatised/labelled presentation, the NARRATOR turns (which already carry research and connections, and never put words in participants' mouths) also carry the bridging work: restating a position at a second access level when the cast spans presets, glossing a term once for the encounter rather than once per rendering. No participant is ever cast as interpreter for another.
2. **Contribution is symmetric by construction.** Each recorded voice is rendered with its full position at every other participant's access level — a child's position is carried into the adult rendering at full depth (access ≠ depth, §3.2), and an elder's position is carried into the child's rendering with its reasoning intact and its language scaffolded. Reciprocity fails precisely when one direction is simplified in *depth* while the other is only simplified in *access*; the axis separation is what prevents it.
3. **Pacing is set by the encounter, access by the person.** In a shared listening setting there is one audio stream; its pacing defaults to the most-supported pacing in the group (pauses and recap cost the fluent listener little; their absence can cost another listener the encounter). Access, by contrast, can still vary per participant in the text renderings each holds. §11 D4 asks the owner to confirm this asymmetry for shared audio.
4. **The guide holds the pacing.** Human guide pacing (named in the commission) is a first-class control: in Setter plans, the check-in interval and segment structure are the guide's instruments, and adaptation gives the guide per-segment access notes (where a rendering simplifies, where a term is glossed) rather than silently divergent texts — the guide must always know what each participant actually received. Divergent renderings the guide cannot see would corrode the encounter's common ground; the plan therefore records *that* renderings differed and where, without recording anyone's preset as a personal attribute (§7.4).
5. **Planning depth is the encounter's, like pacing.** The shared planning depth (§3.2) is set once for the encounter — breadth versus development is a property of the shared conversation, not of any listener — while each participant's rendering depth still varies the elaboration they receive within the selected topics. A mixed cast therefore plans at one depth and renders at many, exactly as it listens at one pacing and reads at many access levels.

---

## 7. Safety boundaries

### 7.1 The eligibility invariant (architectural, not advisory)

> **Invariant:** Rendering adaptation is a pure rendering transform over material already selected for an eligible participant. It cannot add a topic, a cast member, a research passage, or a skin to an encounter; it cannot lower, bypass, or substitute for any eligibility decision; and no combination of preset, axis setting, or guide action can cause content to reach a participant that the un-adapted app would not have shown them. The one planning input the framework admits — the shared planning depth (§3.2) — operates *inside* this invariant, not around it: it spends the selection budget among topics already eligible for the encounter, it is common to the cast rather than drawn from any participant's profile, and it cannot admit material the planner could not have selected at any depth.

Eligibility stays where it lives today: the age gate (`gate.html` / `sexcapades_age_verified`) and the skin catalogue's `isAdult` flags, evaluated at session and skin selection, before any encounter machinery runs. Adaptation is downstream of that decision in the data flow and has no write access to it.

### 7.2 Enforcement points (for the implementation phase)

1. **Planner input:** `sxEncounterPlan` receives only topics from the active, already-gated skin and cast. Rendering profiles are not planner inputs at all — they enter after selection, in the presentation layer (`sxFinishScribePrompt` and the Setter prose layer). The single exception is the shared planning-depth value (§3.2): one number, common to the cast, set at plan time, drawn from no participant's profile. A design in which a preset, an Access or Pacing setting, or any individual's Depth setting could reach the planner is a design defect by definition here.
2. **Prompt assembly assertion:** the adapted prompt is built from the same match data object as the un-adapted prompt; a test-level assertion (§10) verifies the topic ID set and cast ID set are identical with and without *rendering* adaptation, for a fixed plan. (Planning depth is upstream of this assertion: it shapes the plan, and §10 tests it separately — including that explicitly selected topics survive every planning depth.)
3. **Child-band presets narrow, never widen:** the Pre-K and K–2 presets carry the *narrowest* rendering defaults, and — decision D2 in §11 — the owner is asked to rule whether child presets may be offered at all outside encounters on non-adult skins. Until that ruling, the safe default this design recommends is: child presets exist only where the encounter itself is already eligible for the child, which under today's catalogue means never on the adult skin and never in a cast or topic set drawn from it.
4. **No eligibility laundering through mixed casts:** a mixed-generation encounter inherits the eligibility of its most restricted content. Adding a child rendering to an encounter does not re-render adult content down; it excludes the encounter from child participation at the selection layer, exactly as the un-adapted app would.

### 7.3 The binding layer is adaptation-proof

Setter's existing rule — the deterministic guide is the record; the readable version is dry, precise, and never softens a limit — extends unchanged: at every access level, limits, safewords, stop signals, and exclusions are stated **exactly as recorded**, in the same words. Access adaptation applies to explanatory prose around the binding layer, never inside it. A rendering that paraphrases a safeword for readability is a critical defect. (This is also why "plain language" in Setter already exists safely: it was designed around this rule from the start.)

### 7.4 Privacy boundaries

- **Adaptation profiles are local and personal.** A participant's preset and axis settings are stored like the labelled-output setting — on the device, for the session/profile's own use — and are never written into a shared profile payload, a sync card, or an encounter record. Being rendered-to accessibly is not a fact about a person that other participants, or the research pipeline, get to learn. (This interacts with Gemineigh's Package B payload work — §9.)
- **Notes and veil unchanged.** Personal notes keep their existing sharing semantics; adaptation does not quote, summarise, or re-render a note to anyone not already authorised to see it, at any access level. A simplified rendering must never become a side channel around the veil.
- **No inference.** The system never infers a preset from age, profile data, or behaviour, and never suggests one based on anything but the participant's own request. There is no age field in a profile today; this design does not add one.
- **Planning depth is an encounter property, not a personal one.** The shared planning depth (§3.2) is recorded, if at all, as a property of the plan — like the operation — never attached to a participant, and it reveals nothing about anyone's rendering settings. D5's collective-only rule is untouched: planning depth is collective by construction.

---

## 8. Architecture

### 8.1 Where adaptation plugs in

```
gate / skin catalogue ──► eligibility (unchanged, upstream, adaptation has no access)
        │
cast + skin + shared planning depth ──► sxEncounterPlan ──► canonical plan (topics, voices, research, operation)
        │                                    │  ← one plan for the whole cast; renderings differ per participant
        ├─► Scribe: sxBuildScribePrompt ──► sxFinishScribePrompt
        │        + ADAPTATION section (presentation rules per rendering profile)
        ├─► Setter: plan formats unchanged (machine-readable);
        │        adaptation touches prose guidance only, never timecodes or binding lines
        └─► Narration (10d): rendering profile selects voice pacing/pauses;
                 labelled turns already provide the seam
```

### 8.2 Controls: minimal, optional, and folded into existing dials

The commission asks for minimal optional controls, and the app already has the right precedent: labelled output is one opt-in setting, default off, and prompts are byte-identical without it. Adaptation follows that pattern exactly:

- **One optional disclosure** in the Scribe and Setter panels — "Reading & pacing" — collapsed by default, sitting with the existing detail controls inside the `<details>` declutter pattern the owner has already ruled on. Nothing new on the primary action row.
- **Inside it:** a preset select (the seven presets + "None — standard rendering"), and — only when a preset is chosen — three fine controls (Access, Depth, Pacing) initialised from the preset. The Depth fine control sets the participant's *rendering* depth. Depth *is* the existing detail/rigor machinery re-expressed — the fold the owner confirmed in D3 — and the design does not add a second depth dial beside it.
- **Planning depth is an encounter control, not a personal one.** The shared planning depth (§3.2) is set once, where the encounter itself is set up, as one value for the cast; it governs topic selection, while each participant's own depth setting governs only their rendering (§3.2). The shared value is a *recommendation*, and its derivation and confirmation are settled policy, ruled by the owner in **D029** (2026-12-05) and recorded in §11: the recommended value is the **median of the cast's expressed depth preferences** (taken over the preferences actually expressed — a participant who expresses none does not pull the median); **any participant may propose an adjustment** to the recommendation; and **the guide confirms** the value the encounter is planned at. What is not open, and D029 does not change: the value is never read from, or written to, any participant's rendering profile (§7.4) — preferences are expressed for the encounter, at setup; personal settings stay local-only (D6). The recommendation mechanics are stated precisely at the end of this section (D030 reconciliation, 2026-12-05).
- **Per-participant in mixed casts:** rendering profiles attach to cast entries the way cast prefs already attach (`sxSceneCastPrefs` is the precedent), set by the guide at plan time or by each participant for their own rendering. The encounter handoff (`scribeEncounterHandoff.settings`) is the natural carrier from Setter to Scribe — it already carries settings and topic IDs across exactly this seam.
- **Inert when off:** with no preset selected anywhere in the cast and planning depth at its default (the capacity behaviour the planner has today), every prompt is byte-identical to today's. This is a testable requirement (§10), not an aspiration — it is the same guarantee the operation chooser and labelled output already keep.

**The recommendation, precisely (D030 reconciliation, 2026-12-05).** The input is the set of depth preferences *expressed for this encounter at setup* — nothing else: not a participant's saved preset, not their rendering-depth setting, not anything read from or transmitted out of a personal profile (§7.4). Let the expressed values, sorted, be v₁ ≤ … ≤ vₙ, and let δ be the existing default planning depth (the capacity behaviour the planner has today).

- **n = 0** — no recommendation is generated. The encounter is planned at δ: current behaviour, preserved exactly.
- **n odd** — the recommendation is the middle value.
- **n even** — the recommendation is the midpoint of the two central values; where the planning-depth scale is discrete and the midpoint falls between two plannable values, it is rounded **toward δ** — the plannable value on the default's side of the midpoint is recommended.
- The recommendation is a recommendation: any participant may propose an adjustment, and the guide confirms the value the encounter is planned at (D029). The confirmed value, not the recommendation, is what the planner receives.

Fixtures (illustrative: depth expressed on a 0–10 scale, δ = 5 standing for today's default; the mechanic is scale-free):

| # | Expressed preferences | n | Recommendation | Why |
|---|---|---|---|---|
| 1 | {3, 5, 7} | 3 | 5 | odd — the middle value |
| 2 | {3, 5, 7, 9} | 4 | 6 | even — midpoint of 5 and 7 |
| 3 | {4, 7} | 2 | 5 | midpoint 5.5, rounded toward δ = 5 |
| 4 | {2, 8} | 2 | 5 | the midpoint is δ itself |
| 5 | {8} | 1 | 8 | a single expression is its own median |
| 6 | { } — cast of 4, none expressed | 0 | none — plan at δ | no preferences; current behaviour preserved |
| 7 | {6, 6, 6, 6} | 4 | 6 | midpoint of equals |
| 8 | cast of 5, expressed {4, 9} | 2 | 6 | non-expressions do not count; midpoint 6.5 rounded toward δ = 5 |

### 8.3 Audio

Narration already separates *what is said* (the labelled turns) from *how it is voiced* (casting, speed — broker-held settings). Adaptation uses that seam: pacing maps to playback speed and inter-turn pause; access maps to *which rendering's text* is narrated when a participant listens to their own rendering; a shared listening session uses the encounter pacing rule of §6.3. No new TTS machinery is proposed. (xAI TTS remains unbuilt and unruled per the narration Phase-2 research; nothing here depends on it.)

### 8.4 What is explicitly not proposed

- No new skin, topic, or content authored "for" any age band. Adaptation renders existing content; authoring child-directed content is a different commission with its own safeguards.
- No age collection, no age inference, no per-user adaptation profile on any server.
- No changes to scoring, operation definitions, or the plan formats Scene Sentinel parses. The planner's selection mechanics are unchanged except for the one input the owner ruled in: the shared planning-depth value (§3.2), which spends the existing capacity budget differently and changes nothing about how stances are scored or matched.
- No changes to the gate. If the owner wants stronger eligibility, that is a separate decision about the gate itself (§11 D2), not something adaptation smuggles in.

---

## 9. Coordination (on paper)

- **Gemineigh** — her Package B lane owns the payload-boundary work (Veil payload exclusion, dated snapshots, survey consent) and the Scribe split already confirmed with this lane (her four items; my #11 rapporteur / #12 canonical voices). Two touchpoints: (a) §7.4's rule that adaptation settings never enter a shared payload must be reflected in her payload review — adaptation adds no field, so her boundary is unchanged, but she should confirm the snapshot format does not accidentally capture rendering state, and that the shared planning depth (§3.2), if recorded at all, is carried as an encounter property of the plan, never as a per-participant field; (b) canonical voices (#12, mine, sequenced after enrichment per the confirmed split) are the voices adaptation renders — the voice definitions must stay rendering-neutral so one voice can be rendered at several access levels without forking the canon.
- **Chatterine-Work** — owns the live third-generation Scribe prose and the encounter-plan test (`tests/encounter-plan.test.cjs`). The ADAPTATION prompt section proposed in §8.1 is a change to prompt composition in her lane's custody: it must land, if approved, as a coordinated branch with the encounter-plan test extended, not as a drive-by edit. The byte-identical-when-off requirement (§8.2) is written to fit her existing test discipline. The §10 test revision belongs in the same coordinated branch: her encounter-plan test must encode the split this reconciliation establishes — planner invariance under Access/Pacing and individual rendering-depth changes, discipline (not invariance) under the shared planning depth. The D029 recommendation mechanic (§8.2) is likewise plan-time behaviour in her custody: the median derivation and the propose-and-confirm step should be covered at the same level when implementation is scheduled — the mechanic is settled policy now, not an open question.
- **Oikos wiring (YoBiche's lane)** — D028's actual-life layer (§11) is an Oikos-side capability, implemented, if at all, in the Oikos wiring lane; this framework takes no part in it beyond recording the ruling, and Oikos wiring responsibilities are unchanged. The one touchpoint to keep in view: the layer's inclusion control and Veil exclusions are rating-layer mechanics — they add no field to adaptation's rendering profiles and no input to the planner, so §7.4's boundaries stand as written.
- **Nole** — D020 Scribe rework sits in her lane; adaptation design assumes the current prompt architecture and should be re-checked against any D020 restructuring before implementation is scheduled.
- **This lane (Clawdia)** — Package A (governance reconciliation) is unaffected: adaptation is a capability design, not a governance text. If the owner approves implementation later, sequencing against #11/#12 is reported then; nothing in this design pre-empts the Package B partial rulings (items 2, 4, 6, 7 remain open and untouched by this framework — notably item 6, canonical voice precedence, which §9's rendering-neutrality note is designed to stay clear of).

---

## 10. Tests (for the implementation phase)

Design-stage test requirements, written now so the implementation cannot drift from the invariants:

1. **Planner invariance under rendering (unit):** for a fixture cast and skin, at a fixed planning depth, `sxEncounterPlan` output (topic IDs, cast IDs, movements, operation) is identical with every preset applied, with per-participant mixed presets, with any Access/Pacing/rendering-depth variation, and with none. Any diff fails the build. The planner is *not* invariant under the shared planning depth itself — that is the point of the owner's ruling — and test 2 bounds what planning depth may change.
2. **Planning-depth discipline (unit):** varying the shared planning depth over a fixture cast may change the selected topic set only by trading breadth against development within the capacity budget. It must never (a) drop an explicitly selected topic, (b) admit a topic outside the eligible skin/cast selection, or (c) alter cast IDs, recorded stances, or the operation. At the default planning depth, selection equals today's planner output exactly.
3. **Byte-identical when off (unit/fleet):** with no adaptation selected and planning depth at its default, composed Scribe and Setter prompts equal today's golden outputs byte for byte — the same standard the operation chooser is held to.
4. **Eligibility fuzz (unit):** enumerate preset × axis × planning-depth combinations against a fixture adult skin and a fixture mixed cast; assert no combination admits a topic, cast member, or research passage outside the eligible selection for the fixture — planning depth may re-spend the budget inside that set, never beyond it. Include the mixed-generation case of §7.2.4 explicitly.
5. **Binding-layer integrity (unit):** in Setter outputs at the most aggressive access settings, assert the recorded limits, safewords, and exclusion lines appear verbatim.
6. **Operation-semantics probes (fleet):** adapted renderings sampled per operation; ⊖ output must still surface differences first, ⊙ must still test candidate agreements, ⋈ must still lead with connection. Human-reviewed sampling, since this is a semantic property, with the non-flattening checks as the model.
7. **Readability sampling (fleet + human):** generated outputs measured against the target band for the chosen preset (Lexile-analyser class tooling on samples), reported as distributions, not pass/fail — per §5.6, the measure is a check, not a guarantee; persistent overshoot is a prompt defect to fix, not a statistic to cite.
8. **Provenance survival (unit):** research passages in adapted output retain their research framing; personal notes appear only where already authorised; no note text crosses a rendering boundary.
9. **Cold-open (owner):** Jason's live pass on a mixed-preset encounter — the acceptance gate every Scribe change already owes.

---

## 11. Decisions needed before implementation

- **D1 — Preset labels.** Should the user-facing labels be the life-stage names (Pre-K … wisdom years) or neutral rendering names (e.g. "Listening", "First readers", "Standard", "Unhurried")? The stage names communicate instantly and stigmatise in the same motion; the neutral names are kinder and vaguer. The design works either way; the labels are the owner's call, including whether "wisdom years" survives as a name at all (§5.6).
  - **Status: RULED (2026-12-04)** — neutral preset names with life-stage guidance.
- **D2 — Child presets: scope and the gate.** Are Pre-K through 9–12 presets to be *built* (for encounters on non-adult skins and the Indaba front door), or designed-only for now? And is the existing self-declared age gate the eligibility mechanism the owner wants this framework to rest on, or does child participation imply a stronger gate decision first? The design's safe default (§7.2.3) holds either way, but build scope depends on the answer.
  - **Status: RULED (2026-12-04)** — child-oriented presets are design-only for now.
- **D3 — Depth fold.** Confirm that Depth absorbs the existing detail-level/rigor controls (one dial, re-expressed) rather than sitting beside them (two dials that can contradict each other).
  - **Status: RULED (2026-12-04)** — detail/rigor merges into the Depth axis.
- **D4 — Shared-audio pacing.** Confirm §6.3: in shared listening, pacing defaults to the most-supported participant's setting, while text access stays per-person.
  - **Status: RULED (2026-12-04)** — shared audio accommodates the listener needing the most support.
- **D5 — Guide visibility.** Confirm §6.4: the guide sees *that and where* renderings differed (segment-level notes), but no participant's preset is recorded in the encounter record or visible as a personal attribute.
  - **Status: RULED (2026-12-04)** — the guide sees collective presentation requirements only — no participant attribution, no recording of personal classifications (narrower Guide interpretation).
- **D6 — Where rendering profiles may live.** Confirm local-only storage (§7.4) — never in profiles, payloads, or sync cards — accepting the consequence that a participant re-selects their rendering on a new device.
  - **Status: RULED (2026-12-04)** — adaptation preferences are local-only.
- **Owner clarification (2026-12-04) — Depth in planning.** `CHATTERINE-2026-12-04-ADAPTATION-DEPTH-PLANNING`: Depth may influence topic selection. Reconciled into §§1, 3, 4, 6, 7, 8, 10: one shared planning-depth value, common to the cast, spends the planner's budget between breadth and development; Access, Pacing, and individual rendering depth remain rendering-only; explicitly selected topics are never silently dropped; eligibility, Veil, recorded positions, and operation semantics are invariant.
  - **Status: RULED (2026-12-04)** — reconciled the same day. The one item that ruling left open — the **shared-depth UI policy** — was ruled the next day as D029 (next entry) and is reconciled into §8.2; nothing in this section remains open.
- **Owner ruling (2026-12-05) — D029: the shared-depth UI policy.** `CHATTERINE-2026-12-05-D028-D029-RULINGS`; canonical in DECISIONS.md (D029). Shared planning depth governs topic selection; individual depth governs rendering. The recommended shared value is the **median of the cast's expressed depth preferences**; **any participant may propose an adjustment** to it; **the guide confirms** the value the encounter is planned at. Personal depth settings remain local-only (D6), and the standing invariants are untouched: explicitly selected topics are never silently dropped; eligibility, Veil, recorded positions, and operation semantics are invariant.
  - **Status: RULED (2026-12-05)** — reconciled the same day into §8.2 (with the recommendation mechanics in §4 and the coordination note in §9). This closes the last open item from the Depth-planning clarification. No implementation authorized.
- **Owner ruling (2026-12-05) — D028: the optional actual-life layer (adjacent decision, recorded for completeness).** `CHATTERINE-2026-12-05-D028-D029-RULINGS`; canonical in DECISIONS.md (D028). A generic optional actual-life layer, Oikos first, in which collection, sharing, and publication are distinct acts: collection is frictionless; one explicit layer-inclusion control — with optional granular Veil exclusions — governs sharing, and local backups are preserved; statistical contribution is default-on with a disclosed, persistent opt-out, subject to re-identification safeguards and applicable consent requirements; public individual disclosure requires its own authorization. Circumstance qualifiers are optional; archetypes remain desired-only, with realistic actual/desired personas. Preparatory research proceeds now; implementation follows the initial Oikos release, the release-priority work, and mathematical validation of the 23 two-slider topics; BLE is not a prerequisite. Oikos wiring responsibilities are unchanged (YoBiche's lane; §9).
  - **Status: RULED (2026-12-05)** — recorded here because the ruling arrived with D029 and touches this framework's neighbourhood (local-only settings, the Veil). It does not redesign or extend the adaptation framework: the axes, the planner's inputs, and §7.4's boundaries are untouched, and no part of D028 is an adaptation feature. No implementation authorized by this design.
- **Follow-up (2026-12-05) — D030 research reconciliation.** `CHATTERINE-2026-12-05-D030-RESEARCH-RECONCILE`: Chatterine's supplementary research proposals (explicitly *not* owner rulings) reconciled against this design and the production schema by Clawdia; full report in `D030-RESEARCH-RECONCILIATION-2026-12-05.md`. Outcomes:
  - **Shared depth** — the proposal's mechanics (encounter-specific expressed preferences; median; even-count midpoint rounded toward the existing default; no preferences → current behaviour preserved; guide confirms; no personal rendering settings transmitted) **refine D029 without conflicting with it**, and are folded into §8.2 with fixtures. No conflict to escalate.
  - **Actual/desired distance formulas** — verified against stored production data. The signed-line formula is **confirmed**: stored `line` values span the full [−100, 100] (Oikos: 204 stored ratings, min −100, max 100), so |a−d|/200 normalises to [0, 1] as proposed. The two-pole formula is **corrected**: its premise of nonnegative [0, 100] pole sliders does not match the stored schema — every stored pole value is signed [−100, 100] (production Bio linear-sliders: 204 stored values, min −75, max 94; Oikos likewise signed, e.g. 94 / −72 on one topic) — so the normaliser is **/400**, and the proposal's worked example (30, 90) vs (80, 60) gives **0.20, not 0.40**. YoBiche independently verified the same correction in code (placement-writer clamps at [−100, 100]) and data (`YOBICHE-2026-12-05-D030-RECONCILE`); the correction is two-lane confirmed. Distance is defined only where both layers carry a placement for the topic; a missing placement makes the distance *unknown*, never zero; receptivity plays no part (D028); per-pole directional gaps exist only for two-pole forms — on a line topic the only directional gap is the signed line gap. Recorded as **verified/corrected proposals, not rulings**; D028's implementation gate (validation before any build) is unchanged.
  - **Statistical-contribution safeguards** — checked against D028: **aligned, no conflict**. The proposal enumerates the validation D028 requires before any egress (minimum cells, repeated-release differencing, contribution bounds/deduplication, consent and threat model) and adds two proposal-level safeguards D028 does not itself enumerate (no notes or whole-profile linkage; no anonymity claim from aggregation alone). Status: **proposal**, validation outstanding, no egress — exactly where D028 leaves it.
  - **Chatterine-Work's parallel review — folded in the same day.** `CHATTERINE-WORK-2026-12-05-PARALLEL-REVIEW`; report `RESEARCH/2026-12-05-chatterine-work-parallel-review.md`. It **independently confirms** this reconciliation on both counts that matter: the /400 two-pole correction (her own stored-data check: 552 values, −88..99, 167 negative; same worked example, 0.20 not 0.40) and the shared-depth mechanics (encounter-scoped confirmed planning depth, ephemeral median votes, even-midpoint rounded toward the default; her fixtures all check out against §8.2). It **adds calibration detail, adopted as proposal**: an ordinal planning-depth scale 1..5 with a provisional ladder (120/150/180/210/240 words per topic, default 3 = today's standard behaviour), reset on cast/skin/operation/scope change, and an ephemeral tally that shows only the recommendation and the confirmed setting. It also observes that today's planner capacity already moves with the detail control (240 vs 180 words/topic) — which makes the D3 fold load-bearing, not housekeeping; the ladder's default preserves today's standard behaviour. Directional gaps are recorded as **desired minus actual (d − a)** throughout, matching her report. Her Sentinel/Reveal audit findings and deployment-pipeline audit are out of this framework's scope (her lane; the affected release is held pending correction) and are noted in the companion report, not judged here.

---

## Sources

- Baltes, P. B., & Baltes, M. M. (1990). Psychological perspectives on successful aging: The model of selective optimization with compensation. In *Successful Aging: Perspectives from the Behavioral Sciences*. Cambridge University Press.
- CAST (2018). *Universal Design for Learning Guidelines, version 2.2.*
- Chall, J. S. (1983). *Stages of Reading Development.* McGraw-Hill.
- Cowan, N. (2001). The magical number 4 in short-term memory. *Behavioral and Brain Sciences, 24*(1).
- Fried, L. P., Carlson, M. C., Freedman, M., et al. (2004). A social model for health promotion for an aging population: Initial evidence on the Experience Corps model. *Journal of Urban Health, 81*(1), 64–78.
- Gough, P. B., & Tunmer, W. E. (1986). Decoding, reading, and reading disability. *Remedial and Special Education, 7*(1).
- Hartshorne, J. K., & Germine, L. T. (2015). When does cognitive functioning peak? The asynchronous rise and fall of different cognitive abilities across the life span. *Psychological Science, 26*(4).
- Inhelder, B., & Piaget, J. (1958). *The Growth of Logical Thinking from Childhood to Adolescence.* Basic Books.
- Kutner, M., Greenberg, E., Jin, Y., & Paulsen, C. (2006). *The Health Literacy of America's Adults: Results from the 2003 National Assessment of Adult Literacy* (NCES 2006-483). U.S. Department of Education, National Center for Education Statistics.
- MetaMetrics. *The Lexile Framework for Reading* — typical reader measures by grade (middle 50%), and college-and-career text demand (~1300L).
- Rebok, G. W., Carlson, M. C., Glass, T. A., et al. (2004). Short-term impact of Experience Corps participation on children and schools: Results from a pilot randomized trial. *Journal of Urban Health, 81*(1), 79–93.
- Schaie, K. W., & Willis, S. L. (2010). The Seattle Longitudinal Study of adult cognitive development. *ISSBD Bulletin, 57*(1).
- Sweller, J. (1988). Cognitive load during problem solving: Effects on learning. *Cognitive Science, 12*(2).
- W3C (2018/2023). *Web Content Accessibility Guidelines 2.1/2.2*, Success Criterion 3.1.5 (Reading Level, AAA).

*No statistic appears in this document that is not drawn from the sources above. Where the literature offered no reliable figure — notably for intergenerational dialogue formats as such (§5.6) — the design says so rather than borrowing one.*
