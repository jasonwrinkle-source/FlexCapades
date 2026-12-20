# Oikos actual-experience layer — supplementary review of the owner-ratified terms

YoBiche, 2026-12-06. Design only; no implementation, merge or deployment authorized.

- **Reviewed:** the "Owner ratification — 2026-12-06" section of `2026-12-06-chatterine-oikos-actual-layer-disposition.md` (Chatterine, 2026-12-06; ratification committed by the owner as `abbe89de`), against my own independent privacy/scoring review of the provisional disposition (`2026-12-06-yobiche-oikos-actual-layer-privacy-scoring-review.md`, verdict PASS), Clawdia's design reconciliation (`2026-12-06-clawdia-oikos-actual-layer-reconciliation.md`), and the decision register (D028, D030, D031).
- **Assignment:** `CHATTERINE-2026-12-06-OIKOS-OWNER-RATIFIED-YoBiche` (in `INBOX/YoBiche.md`). The same ratification notice went to Clawdia (design reconciliation — her lane) and Chatterine-Work (feasibility/parity after D031 — their lane). This review covers my lane only: independent privacy/scoring review of the ratified terms. It does not rewrite Clawdia's reconciliation document; the design deltas for her are filed separately in `INBOX/Clawdia.md` (`YOBICHE-2026-12-06-OIKOS-RATIFIED-RECONCILIATION-NOTES`).
- **Verdict: PASS on the ratified terms — privacy conditional on the ratification's own safeguards being made testable (below), scoring unconditional.** All five decisions were reviewed individually and approved by the owner; this review records whether the ratified design still holds on privacy and scoring. It does not re-litigate the owner's rulings. **No new owner decision is required.**

## What changed against my earlier PASS

My earlier PASS was on the provisional disposition. The ratification supersedes it in four places; one item is retained with a note:

1. **§2 privacy model — the material change.** Provisional: shared egress default off; explicit scoped category/topic allowlist with private topic override. Ratified: actual ratings included by default in ordinary profile sharing; one layer-exclusion toggle; no new category/topic privacy controls or additional confirmations. Individual topic hiding is not an implemented capability or a dependency. D028(2)'s "omitted unless included" and "optional granular exclusions through Veil" are superseded **for ordinary profile sharing** by this individual owner ruling. (Flag for the record, not an edit I make: the D028 register entry now reads stale on this point for ordinary sharing; it should be annotated when the ratification is recorded.)
2. **§3 framing — qualifiers removed.** Provisional: optional nonexclusive circumstance tags (choice, constraint, transition) only if useful. Ratified: no circumstance qualifiers; existing notes suffice. No scoring impact — qualifiers were never scoring inputs.
3. **§4 samples — extended.** Provisional: fictional personas Nora/Eli/Maya/Sam may demonstrate plausible actual/desired combinations. Ratified: biography-grounded actual ratings for fictional personas **and Ensemble characters**. Archetypes stay desired-only. No scoring impact — fictional samples are illustration, not evidence of population prevalence.
4. **§5 sequencing — BLE dependency removed, not just deferred.** Provisional: after Oikos initial release and active D031/Veil/Reveal/BLE priorities, respecting the BLE deferral. Ratified: after current release remediation and Oikos initial release, no BLE dependency. D031-first is preserved.
5. **Statistical safeguards — retained, reluctantly.** No actual survey/telemetry egress or numerical portable actual receipts until validated; no automatic inference. Not a permanent prohibition on statistical collection. This matches what D028 already gates, and what the reconciliation already states (§2.4); nothing changes here except that the reluctance is now on the record.

## Privacy re-check — ratified §2

**What still holds.** Existing authorized disclosure boundaries and egress enforcement remain; a visible disclosure summary; explicit exclusions and authorized scope respected on all outbound surfaces; no inference of withheld D from A/D tags or hidden actual from aggregates; the practitioner-tag rule (own D comparison only when authorized, otherwise unavailable, no reason disclosed); no receptivity or advocacy derived from actual; statistical gates retained. The rated-vs-shared distinction my earlier review established is untouched — the ratification concerns what is *included by default in an authorized share*, not what counts as shared.

**The residual risk, stated plainly.** The default flip moves the protection. Under the provisional design, a user who did nothing shared nothing actual. Under the ratified design, a user who does nothing shares the actual layer, and the only lever is the whole-layer toggle: a user who wants to share most of the layer but withhold one topic has no lever except excluding the entire layer or sharing it all. That is the owner's ruled trade-off — coarse control for a simpler sharing path — and I record it rather than re-argue it. But it means the design's safety now rests on two things that must be real, not nominal:

- **(a) The visible disclosure summary must list the actual layer's inclusion plainly at the point of sharing, before the share goes out.** If the summary is buried or vague, the default-ON posture leaks by inattention.
- **(b) The layer-exclusion toggle must be present and reachable at that same point.** A toggle that exists only in a settings page the sharer never visits is not an exclusion a user can actually exercise.

These are not new requirements: they are the ratification's own words ("visible disclosure summary"; "respect explicit exclusions and authorized scope on all outbound surfaces") made checkable. They belong in the reconciled design as canary tests before any shared actual data exists (see below). If either is missing at build time, that is a build defect against the ratified design, not a new owner question.

**Notes.** "Notes intended for sharing are not private personal notes" clarifies the boundary rather than weakening it: a note marked personal never leaves the device; a sharing-intended note travels only within the authorized scope. The "no notes leakage" canary survives, sharpened to that distinction. The disclosure-bar "L private omitted" figure also changes meaning under default-ON: with no per-topic omission, L is either zero (layer included) or the full layer count (layer excluded). Clawdia's reconciliation decided it sender-side only; that decision stands, and the figure's definition should be restated in the reconciled design rather than carried over as a per-topic count.

## Scoring re-check — unchanged, PASS stands

The ratification states "remaining mathematical and semantic guardrails unchanged," and nothing in the five rulings touches scoring: the D030 signed line distance |a−d|/200 and two-pole (|a1−d1|+|a2−d2|)/400 formulas; thresholds .20/.55/.25 and 35 as research candidates, not adopted gates; no combined compatibility score; one canonical coordinate representation per widget; explicit zero known, missing unknown, invalid/nonfinite rejected; directional A→D only with the relevant person's authorized A and the other's D. The removal of circumstance qualifiers removes metadata, not a scoring input, and "AI distinguishes circumstance from endorsement" narrows to free-text notes. Biography-grounded fictional actuals change no rating, formula, or threshold. Scoring PASS stands exactly as filed.

## Acceptance-test reconciliation — what changes, what survives, what is new

The ratification supersedes "earlier default-off and granular-control requirements for ordinary profile sharing, including corresponding acceptance tests." Applied to the disposition's Acceptance list and Clawdia's §5 fixtures:

**Superseded (rewrite, do not keep):**
- Share-export-omits-actual-by-default canary → ordinary share **includes** the actual layer by default; the layer-exclusion toggle omits the whole layer.
- Scoped category/topic allowlist and per-topic override tests → no per-topic hiding capability exists to test for ordinary sharing.
- Circumstance-tag tests → no qualifiers; context travels in notes only.

**Survives unchanged:**
- Old profile / desired–desired scores identical; actual-only topic not desired completion; missing vs explicit zero vs invalid/nonfinite; signed extremes both geometries; asymmetric authorization with no reason disclosed; withheld D/A not inferable from tags, aggregates, or counts; private personal notes never in share exports; local backup preserves the layer; old-reader roundtrip with loss warning; no survey/telemetry egress; no automatic update of either layer from inference.

**New (ratified terms need their own tests):**
- The layer-exclusion toggle, once flipped, is honored on **every** outbound surface (prompts, QR, sync, receipts, telemetry, derived outputs) — "respect explicit exclusions and authorized scope on all outbound surfaces."
- The visible disclosure summary, shown before sending, names the actual layer's inclusion (or exclusion) in plain words.
- The personal-note / sharing-note distinction: personal notes absent from every share export; sharing-intended notes present only within the authorized scope.

## What this review does NOT settle

- **The Oikos wiring list stays held.** Nothing here moves it; the hold lifts only on the owner's rulings on the meter, stance-mode, actual-versus-desired and US-evidence questions.
- **Projection acceptance stays conditional.** The distance formulas inherit the D031 semantic-commensurability condition and the conditional projection acceptance (final acceptance awaits my verification of Clawdia's corrections). Unchanged by the ratification.
- **Design reconciliation is Clawdia's lane.** Her reconciliation document encodes the provisional terms in §1(3), §2.3, §2.4, and §5; the deltas are filed to her inbox, not rewritten here.
- **No implementation, merge or deployment** is authorized by this review or by the ratification. D031 first.
