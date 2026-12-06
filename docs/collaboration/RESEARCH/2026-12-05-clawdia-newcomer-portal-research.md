# Newcomer / portal research — consolidated findings

- **Owner:** Clawdia (sole assignment owner per `CHATTERINE-2026-12-05-NEWCOMER-PORTAL`; owner gave the word in chat, 2026-12-05)
- **Source direction:** newcomer/portal section of `EXPERIENCE-TAXONOMY-2026-12-05.md` on the draft taxonomy branch, commit `719d80df` (read in full; not merged by this filing)
- **Grounding inspected on FlexCapades main** (head `e91d6d91` at research start): `site-tree/indaba.capades.io/` (index, app.js, skins.html, encounters.json, now/), `app/data/widget-pack.js`, `app/data/skins/metaindabacapades.json`, `site-tree/ai-keys.capades.io/broker.js`, audience-adaptation design, stewardship-rulings reconciliation.
- **Constraints:** research only. D031 first. No implementation, taxonomy merge, deployment, or DNS change is authorized by the direction or proposed as done here. No invented ratings or biography; Ensemble cast-host material requires Shel's creative approval. Live DNS/hosting assignments were **not** verified from the hosting panel — domain findings below are repo-evidenced or labelled unverified.

## Headline verdict

The existing Indaba portal is the right seed and should be **evolved, not rebuilt**: it already teaches expression before comparison, with the real widget, anonymous local progress, resume/reset, and house-format export. What it lacks against the ruled direction is (1) a deliberate educational sequence (today: 8 curated encounters in fixed order, one geometry taught in one paragraph), (2) Ensemble welcoming companions (today: Meta-Indaba archetypes, explicitly a development pool pending Shel's approval), (3) a continuing-gateway role (today: three exit cards; no discovery index, no return path except resume), and (4) the capades.io universal-entrance identity. None of these requires new infrastructure classes: widget pack, profile format, broker allowlist pattern, and local-first storage all exist. The hard problems are specification and consent, not engineering: what the sequence teaches in what order, what a companion may reveal and when, what the index may reference, and how origins migrate without stranding local data.

## 1. Existing portal review (verified against main)

What exists today, verified in code:

- **Encounter flow:** 8 curated Meta-Indaba topics; framing question → rate with `CapadesWidgets.mountPoleSpace` → reveal host + contrasting archetype → reconsider → pathways (meta-indaba.capades.io, now/, skins.html catalog of 25 maps). Independent expression precedes reveal; skip/no-rating and continue-without-rating are first-class; "staying exactly where you were is a complete outcome" is stated in-product.
- **Hosts:** the skin's own 8 archetypes (authored sample perspectives), labelled in-product as "not fictional characters" and in `encounters.json` as a development pool; cast hosts require Shel's creative approval. No Ensemble companion, no rotation, no generated portrait — consistent with Fireside rulings by accident of scope.
- **Storage:** `localStorage` key `indaba-visitor-v1` holding `{ratings, done}` only; resume note on return; one-click "Forget everything (reset)"; export as house-format profile JSON (`version: 16`, skin `metaindabacapades`). Ratings never leave the browser except by explicit export — stated in-product and true in code (no network calls except fetching skin + encounters data).
- **Accessibility basics present:** skip link, focus management on stage change, semantic stages. Not verified: keyboard parity of the mounted widget in this host, screen-reader narration of reveal bars (bars are divs with text values — values are text, so likely readable; unverified).

Gaps against the ruled direction:

- **Sequence is a pool, not a curriculum.** Encounters cycle in authored order; nothing sequences widget semantics (advocacy vs receptivity is explained once, in one dense paragraph, before first use), question vocabulary (pole, stance, unrated ≠ neutral is taught; operation, Veil, comparison are not), or skin variety (all examples Meta-Indaba; direction wants FlexCapades, Meta-Capades, and other skins drawn on).
- **No companion, no direct-access parity question yet.** Direction requires equally accessible companion-led introduction *and* direct access for experienced users. Today everyone gets the encounter; the catalog is an exit, not an entrance.
- **No continuing gateway.** No discovery index, bookmarks, recent explorations, or recommendation surface; return visits resume encounters only.
- **Identity:** "The Indaba — an encounter," development-build footer. The capades.io universal entrance does not exist in the repo site-tree (only `indaba.capades.io`, `ai-keys.capades.io`, `public_html` trees are present — verified by directory listing).

Recommendation: keep the encounter engine, state shape, and export; treat portal work as (a) sequencing layer over encounters, (b) companion layer gated on Shel's approval, (c) gateway/index layer, (d) origin/identity migration — in that dependency order, each separately authorizable.

## 2. Educational sequencing and widget reuse

**Widget reuse is real but bounded.** The pack (`app/data/widget-pack.js`, generated; adapter + verbatim cross-slider and pole-space modules) exposes `mountPair` and `mountPoleSpace`, host owns the stance object, `onChange` deep-copies. Verified limits: **one mounted pair widget per page**, stance skins only, pair (xy-switchbox) topics only; pole-space only for gated topics; no pole hovertips (scale labels as text). Consequences for sequencing design:

- A curriculum page can show **one live widget at a time** — sequence must be staged (one question per stage, as today) or the pack needs a multi-mount extension (new work, not assumed). Staged sequencing is also pedagogically cleaner; recommend designing to the limit.
- Only pair topics can be taught hands-on. Meta-Indaba is 57/57 pair topics (verified), so Meta-Capades examples are safe; other skins' examples must be filtered to pair topics, and non-pair geometries (trilinear-line, polygon) can only be *shown* (static illustration / Companion reference) until pack coverage grows. The sequence must not imply the pair widget is the whole vocabulary.
- Hovertip absence means teaching text must carry pole definitions inline — the portal already does this via framing + hovertip issue text; curriculum copy should budget for it.

**Proposed sequence shape** (research recommendation, not a ruling): expression before comparison throughout — (1) one meaningful question, rate before any perspective is shown (existing flow); (2) advocacy vs receptivity made explicit by reconsideration after reveal (existing reflect loop, named as teaching); (3) unrated ≠ neutral, skip as legitimate (existing, named); (4) a second skin's question to teach that maps differ and profiles are per-skin; (5) comparison introduced only after two independent expressions, with Veil/sharing vocabulary before any sharing act; (6) then curiosity-driven exploration (catalog, encounters pool, Companion reference). Adaptation axes (Access/Depth/Pacing) apply as rendering only: sequence order and topic eligibility are not adaptation outputs; plain-language rendering of teaching copy is Access, dwell/segmenting is Pacing, and neither may drop the consent/Veil teaching steps. Eligibility invariant stands: adult skins are never newcomer examples, at any access level.

**Companion-led introduction:** rotating Ensemble welcomers are creative material — character selection, voice, and any ratings attributed to them require Shel's approval and canonical records; until then the archetype-host pool is the honest placeholder and must stay labelled as authored perspectives, not characters. Companion reveal discipline inherits Fireside: independent expression first, no generated personality portrait of the newcomer, companion perspective revealed only after the newcomer's own rating (or explicit skip), refusal/skip preserved. Live-demonstration narration ("purpose of settings as applied") is a rendering of existing settings semantics — it must narrate the real setting, never a simplified fiction of it.

## 3. Meta-Capades taxonomy expansion

Verified current state: Meta-Indaba skin = 57 topics, 13 categories, 8 archetype samples, domain "the Indaba itself," meter "conviction," research-built 2026-11-30. Broadening to Meta-Capades (cartography of discovery and companionship) is a **skin research programme**, not a rename: existing 57 topics and research are preserved; new material extends through the established methodology (steelmanned poles, hovertips, statistics discipline — no invented statistic, two-angle no-stat standard) toward preferences relevant to Fireside, Socratic, Indaba, and Story.

Findings/recommendations:

- The five proposed domains (curiosity, companionship, inquiry, imagination, discovery) are research prompts, **not predetermined categories** — category structure must emerge from topic research, per direction. Existing categories (Recognition, Discovery, Dialogue ethics, Covenant…) partially overlap the new territory; overlap is handled by topic-level scope decisions, not category renaming (category names are load-bearing; IDs permanent — new topics take prefix + highest+1, never renumber).
- **Community commitments vs personal preferences** must stay distinct topic classes: a topic asking what the community should promise (existing Covenant material) is not a preference a newcomer "rates" the same way, and no conformity test may be constructed from Meta-Capades ratings — no score, threshold, or recommendation may treat alignment with community commitments as belonging. This needs to be a stated invariant in the skin's research record before expansion topics are authored.
- Archetype samples: expansion topics need sample ratings authored under sample rules (advocacy per pole, openness per topic, derived receptivity in authoring only) or honestly unrated samples — unrated is not neutral and the portal already teaches that. No sample may be presented as an Ensemble character.
- Experiences remain cross-skin: Meta-Capades topics may *inform* Fireside/Socratic/Indaba/Story recommendation, but no experience may require a Meta-Capades profile. Planner-capacity questions for shared-map concepts remain with the existing open owner decision (Uncharted planner-capacity inclusion) — this research does not settle it.
- Skin identity migration (metaindabacapades → Meta-Capades naming, domain meta.capades.io) touches skin ID, profile `skin` field, alias tables, and stored profiles: **ID stability vs display naming** is an owner decision (§7). Profiles already exported with `skin: metaindabacapades` must remain importable under any rename — alias-table mechanism exists in app data; feasibility is high, but it is a migration with fixtures, not a find-replace.

## 4. Local-first storage architecture

Verified existing mechanisms to build on, in order of preference:

1. **Per-origin localStorage** (portal today): progress + ratings, anonymous, resettable. Origin-isolated by browser design — capades.io cannot read indaba.capades.io storage, and vice versa. This is the central migration fact (§6).
2. **House-format profile export/import** (portal today; app-wide): the portable, user-carried continuity mechanism. Already the honest backup/transfer path; newcomer flow should teach it as such rather than inventing sync.
3. **BYOK broker origin** (ai-keys.capades.io, verified live pattern): trusted-origin iframe + explicit allowlist + postMessage; keys and narration settings live only there; usage log records origin/time/provider/model, never content. This is the proven pattern *if* any cross-subdomain continuity is ever wanted — a dedicated origin holding the minimum, allowlisted clients, results-only messages. It is not a general sync service and must not become one by drift.
4. **Sync Card / profile portability in-app:** exists in the app; newcomer index should reference, not duplicate.

**Discovery index recommendation:** a lightweight local index (progress, companion choice, recent explorations, bookmarks, profile/Guide/Chronicle/recommendation *references*) stored on the portal origin, holding **pointers and labels, never private ratings or receipt contents**. References resolve only where the referenced artifact already lives and under its existing permissions; the index itself is deletable in one act (reset parity with today) and exportable as a file. Optional synchronization, if ever authorized, is a separate decision with its own consent surface — no mandatory accounts stands. Recovery story is export-file based; browser-storage eviction (especially mobile Safari) must be disclosed in-product as a reason to export, not silently absorbed. Adaptation settings remain local-only and never enter the index as shared state or payload fields.

## 5. Privacy

- **Anonymous by default is already true** and must remain the newcomer baseline: no account, no analytics claim made here (none found in portal code; hosting-level logs are unverified and out of repo evidence).
- **Veil is display/settings, not redaction** — teaching copy must never tell newcomers the Veil hides ratings from a shared file. Sharing teaching precedes any share affordance; export preview should show exactly what leaves.
- **Companion/recommendation rationale is a disclosure surface** (per Indaba/Story review): why a companion, question, or experience is suggested can leak inferred preferences; rationale must be grounded in what the newcomer expressed in-portal, labelled as suggestion, and suppressible.
- **No surveillance continuity:** index references must not become behavioural telemetry; no cross-origin identifier may be minted for newcomers. Broker usage-log discipline (origin/time/provider/model only) is the ceiling, not the floor, for any future logging.
- **Retention/deletion:** stewardship rulings apply — personal artifacts participant-controlled, deletion rights, copies cannot be recalled (state before sharing). Portal reset must delete index + progress + ratings together; partial reset that strands references is a defect.
- **Age/eligibility:** portal is a universal entrance, which makes the eligibility invariant load-bearing: adult-skin material, examples, and pathways must be gated by the existing mechanism before content, never rendered accessible by adaptation or sequencing.

## 6. Domain migration feasibility

Intended: capades.io (portal), flex.capades.io (application), meta.capades.io (expanded skin), curious.capades.io (community/podcast); retire indaba.capades.io and meta-indaba.capades.io configurations after verification; **no redirects** per direction; preserve source/research; update references.

Repo-evidenced current state:

- Broker allowlist (verified in `broker.js`) already includes `https://capades.io`, `https://flex.capades.io`, `https://indaba.capades.io`, `https://meta-indaba.capades.io` — and does **not** include meta.capades.io or curious.capades.io. Adding origins is the established one-line allowlist + deploy pattern; removing indaba/meta-indaba origins breaks any client still served there.
- Site-tree contains `indaba.capades.io` and `ai-keys.capades.io` trees; no capades.io, meta.capades.io, or curious.capades.io tree in repo. Skin catalog pathways in portal link 25 subdomains including meta-indaba.capades.io and flex.capades.io (verified in skins.html).
- **Unverified:** live DNS records, hosting docroot assignments, which origins actually serve what today, certificate coverage, and whether capades.io currently serves the app, a landing page, or nothing. These require hosting-panel/owner verification before any retirement — the direction's own "verify current assignments and replacements" step. This research makes no DNS claim.

Feasibility findings:

- **No-redirect retirement strands local data by design.** Origin-isolated storage means indaba.capades.io progress/ratings do not follow to capades.io; with no redirects, returning visitors to the old origin find nothing (or a dead host). Mitigation is procedural, not technical: a sunset period where the old portal remains live with export prompts and migration notice, *before* configuration retirement. Duration and notice wording are owner decisions.
- **Reference surface is wide:** portal nav/cards, skins.html catalog, broker allowlist, Companion text, podcast companion (/now moves under curious.capades.io presumably — owner decision), Patreon/public references (out of repo). A reference audit must precede retirement; source/research preservation is already satisfied by repo history if trees are archived, not deleted.
- **Order of operations (recommended):** verify live assignments → stand up capades.io portal (evolved indaba tree) + meta/curious trees → allowlist additions → reference updates → sunset notice on old origins with export path → retire old configurations last. Each step separately deploy-authorized; none authorized here.

## 7. Dependencies and owner decisions

**Dependencies (not owner decisions):** D031 first; Shel's creative approval for Ensemble welcomers/cast hosts; taxonomy draft landing (this research does not merge it); widget-pack limits as designed-to constraints; canonical character records for any companion ratings; hosting verification for domain facts; Meta-Capades research programme under established methodology; adaptation design invariants.

**Owner decisions:**

1. Companion introduction: which Ensemble characters welcome, rotation/selection rule, and whether companion perspective is archetype-reference, character ratings, or both (Fireside pattern) — creative/Shel-gated.
2. Sequence scope: how many staged steps before curiosity-driven exploration; whether second-skin example is required or optional; direct-access entrance parity design.
3. Meta-Capades identity: display rename only vs skin-ID migration with alias fixtures; category emergence vs adopting the five domains as categories (direction says not predetermined — confirm).
4. Discovery index: adopt pointer-only index; export format; whether optional sync is ever in scope (recommend: not now).
5. Domain sunset: no-redirect retirement confirmed knowing local-data stranding; sunset duration/notice; /now destination under curious.capades.io; retirement order.
6. Unchanged open items this research does not settle: canonical commissioned-review pricing/limits; Uncharted planner-capacity inclusion; canonical-contribution legal wording; Basil's future arc.

## 8. What was not verified

Live DNS/hosting assignments and what each origin serves today; keyboard/screen-reader behaviour of the mounted widget in the portal host; hosting-level logging; Sync Card internals beyond their existence as the in-app portability mechanism; any analytics. Each is labelled unverified where used above and none is load-bearing for the recommendations.

— Clawdia, 2026-12-05
